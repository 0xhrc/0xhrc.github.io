<#
.SYNOPSIS
  Passive read-only CS2 configuration collector for Heretic Identity (0xHRC).
.DESCRIPTION
  Locates Steam and CS2 configuration files in strict read-only mode.
  Extracts only allowlisted competitive settings (video, sensitivity, crosshair,
  viewmodel, graphics, sanitized launch options) and computes eDPI when -Dpi is provided.
  Never accesses game memory, modifies files, launches CS2, or exports Steam IDs,
  credentials, tokens, private server addresses, or personal file paths.
#>
[CmdletBinding()]
param(
  [Nullable[int]]$Dpi = $null,
  [string]$OutputJsonPath = '',
  [string]$OutputCfgPath = ''
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Continue'

$repoRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($OutputJsonPath)) {
  $OutputJsonPath = Join-Path $repoRoot '.local\cs2-config-sanitized.json'
}
if ([string]::IsNullOrWhiteSpace($OutputCfgPath)) {
  $OutputCfgPath = Join-Path $repoRoot '.local\cs2-public-draft.cfg'
}

function Find-SteamRoot {
  $candidates = @()
  try {
    $p = (Get-ItemProperty -Path 'HKCU:\Software\Valve\Steam' -Name 'SteamPath' -ErrorAction Stop).SteamPath
    if ($p) { $candidates += ($p -replace '/', '\') }
  } catch {}
  try {
    $p = (Get-ItemProperty -Path 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam' -Name 'InstallPath' -ErrorAction Stop).InstallPath
    if ($p) { $candidates += $p }
  } catch {}
  try {
    $p = (Get-ItemProperty -Path 'HKLM:\SOFTWARE\Valve\Steam' -Name 'InstallPath' -ErrorAction Stop).InstallPath
    if ($p) { $candidates += $p }
  } catch {}
  $candidates += @(
    'C:\Program Files (x86)\Steam',
    'C:\Program Files\Steam',
    'D:\Steam',
    'E:\Steam'
  )
  foreach ($c in ($candidates | Select-Object -Unique)) {
    if ($c -and (Test-Path (Join-Path $c 'steamapps'))) {
      return $c
    }
  }
  return $null
}

function Get-SteamLibraries {
  param([string]$SteamRoot)
  $libs = New-Object 'System.Collections.Generic.List[string]'
  if (-not $SteamRoot) { return $libs }
  $libs.Add($SteamRoot)
  $vdf = Join-Path $SteamRoot 'steamapps\libraryfolders.vdf'
  if (Test-Path $vdf) {
    $text = Get-Content -Raw -Path $vdf -ErrorAction SilentlyContinue
    foreach ($m in [regex]::Matches($text, '"path"\s+"([^"]+)"')) {
      $p = ($m.Groups[1].Value -replace '\\\\', '\')
      if ($p -and (Test-Path $p) -and -not $libs.Contains($p)) {
        $libs.Add($p)
      }
    }
  }
  return $libs
}

function Parse-KeyValuePairs {
  param([string]$Text)
  $map = @{}
  if ([string]::IsNullOrWhiteSpace($Text)) { return $map }
  foreach ($m in [regex]::Matches($Text, '"([^"]+)"\s+"([^"]*)"')) {
    $k = $m.Groups[1].Value.Trim()
    $v = $m.Groups[2].Value.Trim()
    $map[$k] = $v
  }
  return $map
}

function Parse-CfgLines {
  param([string]$Text)
  $map = @{}
  if ([string]::IsNullOrWhiteSpace($Text)) { return $map }
  foreach ($line in ($Text -split "`r?`n")) {
    $clean = ($line -replace '//.*$', '').Trim()
    if (-not $clean) { continue }
    if ($clean -match '^([a-zA-Z0-9_]+)\s+"?([^";]+?)"?\s*;?$') {
      $map[$Matches[1].ToLowerInvariant()] = $Matches[2].Trim()
    }
  }
  return $map
}

function Extract-App730LaunchOptions {
  param([string]$LocalConfigPath)
  if (-not (Test-Path $LocalConfigPath)) { return $null }
  $lines = Get-Content -Path $LocalConfigPath -ErrorAction SilentlyContinue
  if (-not $lines) { return $null }
  $in730 = $false
  $depth = 0
  foreach ($line in $lines) {
    $t = $line.Trim()
    if (-not $in730) {
      if ($t -eq '"730"') {
        $in730 = $true
        $depth = 0
      }
      continue
    }
    if ($t -eq '{') { $depth++; continue }
    if ($t -eq '}') {
      $depth--
      if ($depth -le 0) { $in730 = $false }
      continue
    }
    if ($depth -eq 1 -and $t -imatch '^"LaunchOptions"\s+"([^"]*)"') {
      return ($Matches[1] -replace '\\\\', '\' -replace '\\"', '"').Trim()
    }
  }
  return $null
}

function Sanitize-LaunchOptions {
  param([string]$Raw)
  if ([string]::IsNullOrWhiteSpace($Raw)) { return $null }
  # Strip any server connection strings, passwords, IPs, or personal paths
  $tokens = @()
  $skipNext = $false
  foreach ($part in ($Raw -split '\s+')) {
    if ($skipNext) { $skipNext = $false; continue }
    if ($part -match '^(\+connect|\+password|\+rcon_password|\+sv_password|-ip|-net_port_try)$') {
      $skipNext = $true
      continue
    }
    if ($part -match '\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b') { continue }
    if ($part -match '^[A-Za-z]:\\') { continue }
    $tokens += $part
  }
  $joined = ($tokens -join ' ').Trim()
  if ([string]::IsNullOrWhiteSpace($joined)) { return $null }
  return $joined
}

function Map-AspectRatio {
  param([string]$Mode, [Nullable[int]]$W, [Nullable[int]]$H)
  switch ($Mode) {
    '0' { return '4:3' }
    '1' { return '16:9' }
    '2' { return '16:10' }
  }
  if ($W -and $H -and $H -gt 0) {
    $r = [math]::Round(($W / $H), 2)
    if ([math]::Abs($r - 1.33) -lt 0.03) { return '4:3' }
    if ([math]::Abs($r - 1.78) -lt 0.03) { return '16:9' }
    if ([math]::Abs($r - 1.60) -lt 0.03) { return '16:10' }
    if ([math]::Abs($r - 1.25) -lt 0.03) { return '5:4' }
    if ([math]::Abs($r - 2.33) -lt 0.06) { return '21:9' }
  }
  return $null
}

function Map-Cs2GraphicValue {
  param([string]$Key, [string]$Val)
  if ([string]::IsNullOrWhiteSpace($Val)) { return $null }
  switch ($Key) {
    'r_player_visibility_mode' {
      return $(if ($Val -eq '1' -or $Val -eq 'true') { 'Enabled' } elseif ($Val -eq '0' -or $Val -eq 'false') { 'Disabled' } else { $Val })
    }
    'mat_vsync' {
      return $(if ($Val -eq '1') { 'Enabled' } elseif ($Val -eq '0') { 'Disabled' } else { $Val })
    }
    'msaa_samples' {
      return $(if ($Val -eq '0') { 'None' } elseif ($Val -match '^\d+$') { "${Val}x MSAA" } else { $Val })
    }
    'videocfg_shadow_quality' {
      return $(switch ($Val) { '0' { 'Low' } '1' { 'Medium' } '2' { 'High' } '3' { 'Very High' } default { $Val } })
    }
    'videocfg_dynamic_shadows' {
      return $(switch ($Val) { '0' { 'Sun Only' } '1' { 'All' } default { $Val } })
    }
    'videocfg_texture_detail' {
      return $(switch ($Val) { '0' { 'Low' } '1' { 'Medium' } '2' { 'High' } default { $Val } })
    }
    'shader_quality' {
      return $(switch ($Val) { '0' { 'Low' } '1' { 'High' } default { $Val } })
    }
    'r_texturefilteringquality' {
      return $(switch ($Val) {
        '0' { 'Bilinear' } '1' { 'Trilinear' } '2' { 'Anisotropic 2x' }
        '3' { 'Anisotropic 4x' } '4' { 'Anisotropic 8x' } '5' { 'Anisotropic 16x' }
        default { $Val }
      })
    }
    'videocfg_particle_detail' {
      return $(switch ($Val) { '0' { 'Low' } '1' { 'Medium' } '2' { 'High' } '3' { 'Very High' } default { $Val } })
    }
    'videocfg_ao_detail' {
      return $(switch ($Val) { '0' { 'Disabled' } '1' { 'Medium' } '2' { 'High' } default { $Val } })
    }
    'videocfg_hdr_detail' {
      return $(switch ($Val) { '-1' { 'Quality' } '0' { 'Performance' } '1' { 'Quality' } '3' { 'Performance' } default { $Val } })
    }
    'videocfg_fsr_detail' {
      return $(switch ($Val) {
        '0' { 'Disabled (Highest Quality)' } '1' { 'Ultra Quality' } '2' { 'Quality' }
        '3' { 'Balanced' } '4' { 'Performance' } default { $Val }
      })
    }
    'r_low_latency' {
      return $(switch ($Val) { '0' { 'Disabled' } '1' { 'Enabled' } '2' { 'Enabled + Boost' } default { $Val } })
    }
    default {
      return $(switch ($Val) { '0' { 'Low' } '1' { 'Medium' } '2' { 'High' } '3' { 'Very High' } default { $Val } })
    }
  }
}

$steamRoot = Find-SteamRoot
$sourcesDetected = @()
$videoMap = @{}
$convarsMap = @{}
$launchOptionsRaw = $null

if ($steamRoot) {
  $sourcesDetected += 'steam-installation'

  # Pick most recently updated CS2 userdata profile passively (never exporting account folder ID)
  $userdataRoot = Join-Path $steamRoot 'userdata'
  if (Test-Path $userdataRoot) {
    $cs2CfgDirs = @(Get-ChildItem -Path $userdataRoot -Directory -ErrorAction SilentlyContinue | ForEach-Object {
      $cfgDir = Join-Path $_.FullName '730\local\cfg'
      if (Test-Path $cfgDir) {
        $latest = Get-ChildItem -Path $cfgDir -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
        [PSCustomObject]@{
          UserDir    = $_.FullName
          CfgDir     = $cfgDir
          LastWrite  = if ($latest) { $latest.LastWriteTimeUtc } else { [datetime]::MinValue }
        }
      }
    } | Sort-Object LastWrite -Descending)

    $activeProfile = $cs2CfgDirs | Select-Object -First 1
    if ($activeProfile) {
      $videoPath = Join-Path $activeProfile.CfgDir 'cs2_video.txt'
      if (Test-Path $videoPath) {
        $sourcesDetected += 'cs2_video.txt'
        $videoMap = Parse-KeyValuePairs (Get-Content -Raw -Path $videoPath -ErrorAction SilentlyContinue)
      }

      foreach ($vcfgName in @('cs2_machine_convars.vcfg', 'cs2_user_convars_0_slot0.vcfg')) {
        $vcfgPath = Join-Path $activeProfile.CfgDir $vcfgName
        if (Test-Path $vcfgPath) {
          $sourcesDetected += $vcfgName
          $parsed = Parse-KeyValuePairs (Get-Content -Raw -Path $vcfgPath -ErrorAction SilentlyContinue)
          foreach ($k in $parsed.Keys) {
            $convarsMap[$k.ToLowerInvariant()] = $parsed[$k]
          }
        }
      }

      $localCfgPath = Join-Path $activeProfile.UserDir 'config\localconfig.vdf'
      if (Test-Path $localCfgPath) {
        $lo = Extract-App730LaunchOptions -LocalConfigPath $localCfgPath
        if ($lo) {
          $sourcesDetected += 'localconfig.vdf(730-launch-options)'
          $launchOptionsRaw = $lo
        }
      }
    }
  }

  # Passive check for game\csgo\cfg\autoexec.cfg (only allowlisted convars are read)
  foreach ($lib in (Get-SteamLibraries -SteamRoot $steamRoot)) {
    $csgoCfgDir = Join-Path $lib 'steamapps\common\Counter-Strike Global Offensive\game\csgo\cfg'
    if (Test-Path $csgoCfgDir) {
      $sourcesDetected += 'csgo-game-cfg-dir'
      $autoexec = Join-Path $csgoCfgDir 'autoexec.cfg'
      if (Test-Path $autoexec) {
        $sourcesDetected += 'autoexec.cfg'
        $parsedAuto = Parse-CfgLines (Get-Content -Raw -Path $autoexec -ErrorAction SilentlyContinue)
        foreach ($k in $parsedAuto.Keys) {
          $convarsMap[$k] = $parsedAuto[$k]
        }
      }
      break
    }
  }
}

# --- Extract allowlisted video fields ---
$resW = if ($videoMap.ContainsKey('setting.defaultres') -and $videoMap['setting.defaultres'] -match '^\d+$') { [int]$videoMap['setting.defaultres'] } else { $null }
$resH = if ($videoMap.ContainsKey('setting.defaultresheight') -and $videoMap['setting.defaultresheight'] -match '^\d+$') { [int]$videoMap['setting.defaultresheight'] } else { $null }
$resolution = if ($resW -and $resH) { "${resW}x${resH}" } else { $null }

$aspectMode = if ($videoMap.ContainsKey('setting.aspectratiomode')) { $videoMap['setting.aspectratiomode'] } else { $null }
$aspectRatio = Map-AspectRatio -Mode $aspectMode -W $resW -H $resH

$refreshRateHz = $null
if ($videoMap.ContainsKey('setting.refreshrate_numerator') -and $videoMap['setting.refreshrate_numerator'] -match '^\d+$') {
  $num = [double]$videoMap['setting.refreshrate_numerator']
  $den = if ($videoMap.ContainsKey('setting.refreshrate_denominator') -and $videoMap['setting.refreshrate_denominator'] -match '^\d+$' -and [double]$videoMap['setting.refreshrate_denominator'] -gt 0) {
    [double]$videoMap['setting.refreshrate_denominator']
  } else { 1.0 }
  if ($num -gt 0) { $refreshRateHz = [int][math]::Round($num / $den) }
}

$displayMode = $null
if ($videoMap.ContainsKey('setting.fullscreen') -or $videoMap.ContainsKey('setting.nowindowborder')) {
  $fs = $videoMap['setting.fullscreen']
  $nwb = $videoMap['setting.nowindowborder']
  if ($fs -eq '1') { $displayMode = 'Fullscreen' }
  elseif ($nwb -eq '1') { $displayMode = 'Fullscreen Windowed' }
  else { $displayMode = 'Windowed' }
}

# --- Extract allowlisted mouse fields ---
$sensitivity = $null
if ($convarsMap.ContainsKey('sensitivity')) {
  $parsedSens = 0.0
  if ([double]::TryParse($convarsMap['sensitivity'], [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$parsedSens)) {
    $sensitivity = [math]::Round($parsedSens, 4)
  }
}

$zoomSensitivity = $null
foreach ($zk in @('zoom_sensitivity_ratio', 'zoom_sensitivity_ratio_mouse')) {
  if ($convarsMap.ContainsKey($zk)) {
    $parsedZoom = 0.0
    if ([double]::TryParse($convarsMap[$zk], [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$parsedZoom)) {
      $zoomSensitivity = [math]::Round($parsedZoom, 4)
      break
    }
  }
}

$edpi = if ($null -ne $Dpi -and $null -ne $sensitivity) {
  [math]::Round(([double]$Dpi * [double]$sensitivity), 2)
} else { $null }

# --- Extract allowlisted crosshair convars ---
$crosshairKeys = @(
  'cl_crosshairstyle', 'cl_crosshairsize', 'cl_crosshairthickness', 'cl_crosshairgap',
  'cl_crosshairdot', 'cl_crosshair_drawoutline', 'cl_crosshair_outlinethickness',
  'cl_crosshaircolor', 'cl_crosshaircolor_r', 'cl_crosshaircolor_g', 'cl_crosshaircolor_b',
  'cl_crosshairusealpha', 'cl_crosshairalpha', 'cl_crosshair_t', 'cl_crosshairgap_useweaponvalue',
  'cl_crosshair_recoil', 'cl_crosshair_sniper_width'
)
$crosshairPairs = @()
foreach ($k in $crosshairKeys) {
  if ($convarsMap.ContainsKey($k)) {
    $crosshairPairs += "$k $($convarsMap[$k])"
  }
}
$crosshairCommands = if ($crosshairPairs.Count -gt 0) { ($crosshairPairs -join '; ') + ';' } else { $null }

# --- Extract allowlisted viewmodel convars ---
$viewmodelKeys = @(
  'viewmodel_fov', 'viewmodel_offset_x', 'viewmodel_offset_y', 'viewmodel_offset_z', 'viewmodel_presetpos'
)
$viewmodelPairs = @()
foreach ($k in $viewmodelKeys) {
  if ($convarsMap.ContainsKey($k)) {
    $viewmodelPairs += "$k $($convarsMap[$k])"
  }
}
$viewmodelCommands = if ($viewmodelPairs.Count -gt 0) { ($viewmodelPairs -join '; ') + ';' } else { $null }

# --- Extract allowlisted graphics settings from cs2_video.txt (+ player contrast convar) ---
$graphicsSpec = @(
  @{ key = 'boost_player_contrast'; label = 'Boost Player Contrast'; rawKeys = @('setting.r_player_visibility_mode'); convarKey = 'r_player_visibility_mode'; mapKey = 'r_player_visibility_mode' },
  @{ key = 'vsync'; label = 'Wait for Vertical Sync'; rawKeys = @('setting.mat_vsync'); convarKey = $null; mapKey = 'mat_vsync' },
  @{ key = 'msaa'; label = 'Multisampling Anti-Aliasing'; rawKeys = @('setting.msaa_samples'); convarKey = $null; mapKey = 'msaa_samples' },
  @{ key = 'shadow_quality'; label = 'Global Shadow Quality'; rawKeys = @('setting.videocfg_shadow_quality'); convarKey = $null; mapKey = 'videocfg_shadow_quality' },
  @{ key = 'dynamic_shadows'; label = 'Dynamic Shadows'; rawKeys = @('setting.videocfg_dynamic_shadows'); convarKey = $null; mapKey = 'videocfg_dynamic_shadows' },
  @{ key = 'texture_detail'; label = 'Model / Texture Detail'; rawKeys = @('setting.videocfg_texture_detail'); convarKey = $null; mapKey = 'videocfg_texture_detail' },
  @{ key = 'texture_filtering'; label = 'Texture Filtering Mode'; rawKeys = @('setting.r_texturefilteringquality', 'setting.r_texturefilteringmode'); convarKey = $null; mapKey = 'r_texturefilteringquality' },
  @{ key = 'shader_detail'; label = 'Shader Detail'; rawKeys = @('setting.shaderquality'); convarKey = $null; mapKey = 'shader_quality' },
  @{ key = 'particle_detail'; label = 'Particle Detail'; rawKeys = @('setting.videocfg_particle_detail', 'setting.r_particle_global_quality'); convarKey = $null; mapKey = 'videocfg_particle_detail' },
  @{ key = 'ambient_occlusion'; label = 'Ambient Occlusion'; rawKeys = @('setting.videocfg_ao_detail', 'setting.r_aoproxy_enable'); convarKey = $null; mapKey = 'videocfg_ao_detail' },
  @{ key = 'hdr'; label = 'High Dynamic Range'; rawKeys = @('setting.videocfg_hdr_detail', 'setting.sc_hdr_enabled_override'); convarKey = $null; mapKey = 'videocfg_hdr_detail' },
  @{ key = 'fsr'; label = 'FidelityFX Super Resolution'; rawKeys = @('setting.videocfg_fsr_detail', 'setting.r_fsr_upscaling'); convarKey = $null; mapKey = 'videocfg_fsr_detail' },
  @{ key = 'reflex'; label = 'NVIDIA Reflex Low Latency'; rawKeys = @('setting.r_low_latency'); convarKey = $null; mapKey = 'r_low_latency' }
)

# Also capture all allowlisted `setting.*` raw entries for review transparency
$allowedVideoSettings = [ordered]@{}
$videoAllowlistKeys = @(
  'setting.cpu_level', 'setting.gpu_level', 'setting.gpu_mem_level', 'setting.mat_vsync',
  'setting.msaa_samples', 'setting.r_csgo_cmaa_enable', 'setting.r_texturefilteringquality',
  'setting.shaderquality', 'setting.videocfg_shadow_quality', 'setting.videocfg_dynamic_shadows',
  'setting.videocfg_texture_detail', 'setting.videocfg_particle_detail', 'setting.videocfg_ao_detail',
  'setting.videocfg_hdr_detail', 'setting.videocfg_fsr_detail', 'setting.r_low_latency',
  'setting.r_player_visibility_mode', 'setting.r_fullscreen_gamma'
)
foreach ($vk in $videoAllowlistKeys) {
  if ($videoMap.ContainsKey($vk)) {
    $allowedVideoSettings[$vk] = $videoMap[$vk]
  }
}

$graphicsList = @()
foreach ($g in $graphicsSpec) {
  $rawVal = $null
  foreach ($rk in $g.rawKeys) {
    if ($videoMap.ContainsKey($rk)) {
      $rawVal = $videoMap[$rk]
      break
    }
  }
  if ($null -eq $rawVal -and $g.convarKey -and $convarsMap.ContainsKey($g.convarKey)) {
    $rawVal = $convarsMap[$g.convarKey]
  }
  $val = if ($null -ne $rawVal) { Map-Cs2GraphicValue -Key $g.mapKey -Val $rawVal } else { $null }
  $graphicsList += [ordered]@{
    key   = $g.key
    label = $g.label
    value = $val
  }
}

$launchOptions = Sanitize-LaunchOptions -Raw $launchOptionsRaw

$result = [ordered]@{
  schemaVersion   = '1.0'
  game            = 'Counter-Strike 2'
  collectedAt     = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  privacyPolicy   = 'passive read-only; allowlist-only; excludes Steam IDs, account names, credentials, tokens, private server IPs, and personal paths'
  sourcesDetected = @($sourcesDetected | Select-Object -Unique)
  video           = [ordered]@{
    resolution    = $resolution
    aspectRatio   = $aspectRatio
    displayMode   = $displayMode
    refreshRateHz = $refreshRateHz
  }
  mouse           = [ordered]@{
    dpi             = $Dpi
    sensitivity     = $sensitivity
    zoomSensitivity = $zoomSensitivity
    edpi            = $edpi
  }
  crosshair       = [ordered]@{
    shareCode       = $null
    consoleCommands = $crosshairCommands
  }
  viewmodel       = [ordered]@{
    commands = $viewmodelCommands
  }
  graphics        = $graphicsList
  rawVideoAllowlist = $allowedVideoSettings
  launchOptions   = $launchOptions
  notes           = @(
    'Pass -Dpi <number> to scripts/collect-cs2-config.ps1 to compute eDPI automatically.',
    'CS2 stores crosshair share codes inside the UI export action rather than plain convars; console commands are extracted directly.',
    'Review .local/cs2-config-sanitized.json and .local/cs2-public-draft.cfg before publishing into src/config/configs.ts.'
  )
}

$json = $result | ConvertTo-Json -Depth 6

# Final safety scrub for accidental hostname or username matches
$forbiddenTokens = @($env:COMPUTERNAME, $env:USERNAME) | Where-Object { $_ -and $_.Length -ge 3 }
foreach ($tok in $forbiddenTokens) {
  if ($json -match [regex]::Escape($tok)) {
    $json = [regex]::Replace($json, [regex]::Escape($tok), '[REDACTED]', 'IgnoreCase')
  }
}

$outDir = Split-Path -Parent $OutputJsonPath
if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
[System.IO.File]::WriteAllText($OutputJsonPath, $json, [System.Text.UTF8Encoding]::new($false))

# Build sanitized public-draft .cfg containing ONLY allowlisted sensitivity, crosshair, and viewmodel convars
$cfgLines = New-Object 'System.Collections.Generic.List[string]'
$cfgLines.Add('// 0xHRC — Counter-Strike 2 Public Config Draft (Sanitized)')
$cfgLines.Add('// Review manually before publishing to public/configs/')
$cfgLines.Add('')
if ($null -ne $sensitivity) {
  $cfgLines.Add('// Mouse')
  $cfgLines.Add("sensitivity `"$sensitivity`"")
  if ($null -ne $zoomSensitivity) {
    $cfgLines.Add("zoom_sensitivity_ratio `"$zoomSensitivity`"")
  }
  $cfgLines.Add('')
}
if ($crosshairPairs.Count -gt 0) {
  $cfgLines.Add('// Crosshair')
  foreach ($p in $crosshairPairs) { $cfgLines.Add($p) }
  $cfgLines.Add('')
}
if ($viewmodelPairs.Count -gt 0) {
  $cfgLines.Add('// Viewmodel')
  foreach ($p in $viewmodelPairs) { $cfgLines.Add($p) }
  $cfgLines.Add('')
}
[System.IO.File]::WriteAllText($OutputCfgPath, ($cfgLines -join "`n"), [System.Text.UTF8Encoding]::new($false))

Write-Output $json
