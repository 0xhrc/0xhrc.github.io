<#
.SYNOPSIS
  Read-only hardware inventory collector for Heretic Identity (0xHRC).
.DESCRIPTION
  Queries native Windows CIM/WMI and display APIs in strict read-only mode.
  Outputs an allowlisted, sanitized JSON file to .local/hardware-sanitized.json.
  Never exports serial numbers, UUIDs, MAC/IP addresses, hostname, username,
  device instance IDs, product keys, or personal paths.
#>
[CmdletBinding()]
param(
  [string]$OutputPath = ''
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Continue'

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
  $repoRoot = Split-Path -Parent $PSScriptRoot
  $OutputPath = Join-Path $repoRoot '.local\hardware-sanitized.json'
}

function Get-SafeProp {
  param($Obj, [string]$Name)
  if ($null -eq $Obj) { return $null }
  $prop = $Obj.PSObject.Properties[$Name]
  if ($null -eq $prop) { return $null }
  return $prop.Value
}

function Clean-Text {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) { return $null }
  $v = ($Value -replace '[\x00-\x1F\x7F]', '' -replace '\s+', ' ').Trim()
  if ($v -eq '' -or $v -match '^(To Be Filled By O\.E\.M\.|Default string|System Product Name|Not Specified|None|Unknown)$') {
    return $null
  }
  return $v
}

function Decode-WmiChars {
  param([UInt16[]]$Codes)
  if (-not $Codes) { return $null }
  $chars = foreach ($c in $Codes) {
    if ($c -eq 0) { break }
    [char]$c
  }
  return Clean-Text (-join $chars)
}

function Resolve-PnpVendor {
  param([string]$Code)
  $map = @{
    'ACI' = 'ASUS'; 'AUS' = 'ASUS'; 'AOC' = 'AOC'; 'ACR' = 'Acer'
    'BNQ' = 'BenQ / ZOWIE'; 'DEL' = 'Dell / Alienware'; 'GSM' = 'LG'
    'GBT' = 'Gigabyte'; 'HPN' = 'HP'; 'HWP' = 'HP'; 'LEN' = 'Lenovo'
    'MSI' = 'MSI'; 'PHL' = 'Philips'; 'SAM' = 'Samsung'; 'SNY' = 'Sony'
    'VSC' = 'ViewSonic'; 'IVM' = 'Iiyama'; 'KTC' = 'KTC'; 'HKC' = 'HKC'
    'CMN' = 'Chimei Innolux'; 'AUO' = 'AU Optronics'; 'BOE' = 'BOE'
  }
  if ($Code -and $map.ContainsKey($Code.ToUpperInvariant())) {
    return $map[$Code.ToUpperInvariant()]
  }
  return $Code
}

function Decode-SmbiosMemoryType {
  param([Nullable[int]]$Code)
  switch ($Code) {
    20 { 'DDR' }
    21 { 'DDR2' }
    24 { 'DDR3' }
    26 { 'DDR4' }
    30 { 'LPDDR4' }
    34 { 'DDR5' }
    35 { 'LPDDR5' }
    default { $null }
  }
}

# Read-only Win32 display mode helper for accurate per-display resolution & refresh rate
$displayModes = @()
try {
  Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class DisplayQuery {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct DISPLAY_DEVICE {
        public int cb;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString;
        public int StateFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct DEVMODE {
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmDeviceName;
        public short dmSpecVersion;
        public short dmDriverVersion;
        public short dmSize;
        public short dmDriverExtra;
        public int dmFields;
        public int dmPositionX;
        public int dmPositionY;
        public int dmDisplayOrientation;
        public int dmDisplayFixedOutput;
        public short dmColor;
        public short dmDuplex;
        public short dmYResolution;
        public short dmTTOption;
        public short dmCollate;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmFormName;
        public short dmLogPixels;
        public int dmBitsPerPel;
        public int dmPelsWidth;
        public int dmPelsHeight;
        public int dmDisplayFlags;
        public int dmDisplayFrequency;
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern bool EnumDisplayDevices(string lpDevice, uint iDevNum, ref DISPLAY_DEVICE lpDisplayDevice, uint dwFlags);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern bool EnumDisplaySettings(string lpszDeviceName, int iModeNum, ref DEVMODE lpDevMode);

    public static List<string> GetActiveModes() {
        var list = new List<string>();
        uint idx = 0;
        var dd = new DISPLAY_DEVICE();
        dd.cb = Marshal.SizeOf(dd);
        while (EnumDisplayDevices(null, idx, ref dd, 0)) {
            if ((dd.StateFlags & 0x1) != 0) { // DISPLAY_DEVICE_ATTACHED_TO_DESKTOP
                var dm = new DEVMODE();
                dm.dmSize = (short)Marshal.SizeOf(dm);
                if (EnumDisplaySettings(dd.DeviceName, -1, ref dm)) {
                    bool isPrimary = (dd.StateFlags & 0x4) != 0;
                    list.Add(dm.dmPelsWidth + "x" + dm.dmPelsHeight + "@" + dm.dmDisplayFrequency + (isPrimary ? "|primary" : "|secondary"));
                }
            }
            idx++;
            dd.cb = Marshal.SizeOf(dd);
        }
        return list;
    }
}
"@ -ErrorAction Stop
  foreach ($entry in [DisplayQuery]::GetActiveModes()) {
    $parts = $entry -split '\|'
    $resParts = $parts[0] -split '@'
    $wh = $resParts[0] -split 'x'
    $displayModes += [ordered]@{
      resolution    = "$($wh[0])x$($wh[1])"
      refreshRateHz = [int]$resParts[1]
      primary       = ($parts[1] -eq 'primary')
    }
  }
} catch {}

# 1. CPU (allowlist only)
$cpus = @(Get-CimInstance -ClassName Win32_Processor | ForEach-Object {
  [ordered]@{
    name              = Clean-Text $_.Name
    manufacturer      = Clean-Text $_.Manufacturer
    cores             = if ($_.NumberOfCores) { [int]$_.NumberOfCores } else { $null }
    logicalProcessors = if ($_.NumberOfLogicalProcessors) { [int]$_.NumberOfLogicalProcessors } else { $null }
    maxClockMHz       = if ($_.MaxClockSpeed) { [int]$_.MaxClockSpeed } else { $null }
  }
})

# 2. GPU (allowlist only + read-only 64-bit VRAM lookup for >4GB GPUs)
$regVramMap = @{}
$gpuClassPath = 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}'
if (Test-Path $gpuClassPath) {
  Get-ChildItem -Path $gpuClassPath -ErrorAction SilentlyContinue | Where-Object { $_.PSChildName -match '^\d{4}$' } | ForEach-Object {
    $props = Get-ItemProperty -Path $_.PSPath -ErrorAction SilentlyContinue
    $desc = Clean-Text (Get-SafeProp $props 'DriverDesc')
    $qw = Get-SafeProp $props 'HardwareInformation.qwMemorySize'
    if ($desc -and $qw) {
      $regVramMap[$desc] = [math]::Round(([double]$qw / 1GB), 0)
    }
  }
}

$gpus = @(Get-CimInstance -ClassName Win32_VideoController | ForEach-Object {
  $gName = Clean-Text $_.Name
  if (-not $gName) { return }
  $vramGB = $null
  if ($regVramMap.ContainsKey($gName)) {
    $vramGB = [int]$regVramMap[$gName]
  } elseif ($_.AdapterRAM -and $_.AdapterRAM -gt 0) {
    $vramGB = [math]::Round(([double]$_.AdapterRAM / 1GB), 1)
  }
  [ordered]@{
    name                = $gName
    manufacturer        = Clean-Text $_.AdapterCompatibility
    vramGB              = $vramGB
    currentResolution   = if ($_.CurrentHorizontalResolution -and $_.CurrentVerticalResolution) { "$($_.CurrentHorizontalResolution)x$($_.CurrentVerticalResolution)" } else { $null }
    currentRefreshRateHz = if ($_.CurrentRefreshRate) { [int]$_.CurrentRefreshRate } else { $null }
  }
})

# 3. Motherboard (allowlist only)
$mbRaw = Get-CimInstance -ClassName Win32_BaseBoard | Select-Object -First 1
$motherboard = if ($mbRaw) {
  [ordered]@{
    manufacturer = Clean-Text $mbRaw.Manufacturer
    model        = Clean-Text $mbRaw.Product
  }
} else { $null }

# 4. RAM (allowlist only)
$ramModules = @(Get-CimInstance -ClassName Win32_PhysicalMemory | ForEach-Object {
  $capGB = if ($_.Capacity) { [math]::Round(([double]$_.Capacity / 1GB), 0) } else { $null }
  $speed = if ($_.ConfiguredClockSpeed) { [int]$_.ConfiguredClockSpeed } elseif ($_.Speed) { [int]$_.Speed } else { $null }
  [ordered]@{
    capacityGB   = $capGB
    manufacturer = Clean-Text $_.Manufacturer
    model        = Clean-Text $_.PartNumber
    speedMHz     = $speed
    ratedSpeedMHz = if ($_.Speed) { [int]$_.Speed } else { $null }
    memoryType   = Decode-SmbiosMemoryType $_.SMBIOSMemoryType
  }
})
$ramTotalGB = 0
foreach ($m in $ramModules) {
  if ($null -ne $m['capacityGB']) {
    $ramTotalGB += [int]$m['capacityGB']
  }
}
$ram = [ordered]@{
  totalGB     = if ($ramTotalGB -gt 0) { [int]$ramTotalGB } else { $null }
  moduleCount = $ramModules.Count
  modules     = $ramModules
}

# 5. Storage (allowlist only, zero serials or unique IDs)
$storage = @()
$physDisks = @()
try { $physDisks = @(Get-PhysicalDisk -ErrorAction Stop) } catch {}
if ($physDisks.Count -gt 0) {
  $storage = @($physDisks | ForEach-Object {
    [ordered]@{
      model     = Clean-Text $_.FriendlyName
      mediaType = Clean-Text ([string]$_.MediaType)
      busType   = Clean-Text ([string]$_.BusType)
      sizeGB    = if ($_.Size) { [math]::Round(([double]$_.Size / 1GB), 0) } else { $null }
    }
  })
} else {
  $storage = @(Get-CimInstance -ClassName Win32_DiskDrive -ErrorAction SilentlyContinue | ForEach-Object {
    [ordered]@{
      model     = Clean-Text $_.Model
      mediaType = Clean-Text $_.MediaType
      busType   = Clean-Text $_.InterfaceType
      sizeGB    = if ($_.Size) { [math]::Round(([double]$_.Size / 1GB), 0) } else { $null }
    }
  })
}

# 6. Monitors (EDID manufacturer + model without serials, paired with active display modes)
$wmiMonitors = @()
try { $wmiMonitors = @(Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID -ErrorAction Stop) } catch {}
$monitors = @()
for ($i = 0; $i -lt $wmiMonitors.Count; $i++) {
  $m = $wmiMonitors[$i]
  $mfgCode = Decode-WmiChars (Get-SafeProp $m 'ManufacturerName')
  $mode = if ($i -lt $displayModes.Count) { $displayModes[$i] } else { $null }
  $monitors += [ordered]@{
    manufacturer     = Resolve-PnpVendor $mfgCode
    manufacturerCode = $mfgCode
    model            = Decode-WmiChars (Get-SafeProp $m 'UserFriendlyName')
    productCode      = Decode-WmiChars (Get-SafeProp $m 'ProductCodeID')
    resolution       = if ($mode) { $mode.resolution } else { $null }
    refreshRateHz    = if ($mode) { $mode.refreshRateHz } else { $null }
    primary          = if ($mode) { $mode.primary } else { $null }
  }
}

# 7. Peripherals: Mouse, Keyboard, Headset/Audio (friendly names only, no InstanceId/DeviceID)
function Get-CleanPnpNames {
  param([string[]]$Classes)
  $seen = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
  $items = @()
  $devices = Get-CimInstance -ClassName Win32_PnPEntity | Where-Object {
    $_.Status -eq 'OK' -and $_.PNPClass -in $Classes
  }
  foreach ($d in $devices) {
    $name = Clean-Text $d.Name
    if (-not $name) { continue }
    $mfg = Clean-Text $d.Manufacturer
    $key = "$name|$mfg"
    if ($seen.Add($key)) {
      $items += [ordered]@{
        name         = $name
        manufacturer = $mfg
      }
    }
  }
  return $items
}

$mice = @(Get-CleanPnpNames -Classes @('Mouse'))
$keyboards = @(Get-CleanPnpNames -Classes @('Keyboard'))
$audioDevices = @(Get-CleanPnpNames -Classes @('AudioEndpoint', 'MEDIA'))

# Final strict allowlist payload
$result = [ordered]@{
  schemaVersion = '1.0'
  collectedAt   = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  privacyPolicy = 'allowlist-only; excludes serials, UUIDs, MAC, IP, hostname, username, device instance IDs, product keys, and personal paths'
  pc            = [ordered]@{
    cpu         = $cpus
    gpu         = $gpus
    motherboard = $motherboard
    ram         = $ram
    storage     = $storage
    cooling     = $null
  }
  peripherals   = [ordered]@{
    monitors     = $monitors
    displayModes = $displayModes
    mice         = $mice
    keyboards    = $keyboards
    audioDevices = $audioDevices
    mousepad     = $null
  }
  notes         = @(
    'Windows CIM/WMI does not expose passive hardware identifiers for cooling units or mousepads.',
    'HID peripherals may report generic OS names (e.g. HID-compliant mouse/keyboard); verify exact models manually before publication.'
  )
}

$json = $result | ConvertTo-Json -Depth 6

# Safety assertion: scrub accidental hostname or username matches if any vendor string echoed them
$forbiddenTokens = @($env:COMPUTERNAME, $env:USERNAME) | Where-Object { $_ -and $_.Length -ge 3 }
foreach ($tok in $forbiddenTokens) {
  if ($json -match [regex]::Escape($tok)) {
    $json = [regex]::Replace($json, [regex]::Escape($tok), '[REDACTED]', 'IgnoreCase')
  }
}

$outDir = Split-Path -Parent $OutputPath
if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
[System.IO.File]::WriteAllText($OutputPath, $json, [System.Text.UTF8Encoding]::new($false))
Write-Output $json
