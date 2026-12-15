#requires -Version 5.1
# Interactive setup on the owner's Windows PC. No SMS or inbox requests.
& {
    $ErrorActionPreference = 'Stop'
    $root = 'https://api.sms-gate.app/3rdparty/v1'
    $stage = 'вход в SMSGate'
    $json = $null
    try {
        Write-Host 'Сначала отключите историю и синхронизацию буфера обмена в Windows.'
        Write-Host 'Введите данные Cloud Server из приложения SMS Gateway на вашем телефоне.'
        $login = (Read-Host 'Логин SMSGate').Trim()
        if (!$login -or $login.Contains(':')) { throw 'login' }
        $password = Read-Host 'Пароль SMSGate' -AsSecureString
        $pair = [PSCredential]::new($login, $password)
        $basic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($login + ':' + $pair.GetNetworkCredential().Password))
        $headers = @{Authorization = 'Basic ' + $basic}
        $devices = Invoke-RestMethod -Method Get -Uri "$root/devices" -Headers $headers -MaximumRedirection 0 -TimeoutSec 20
        $stage = 'поиск телефона с ключом шифрования'
        $active = @($devices | Where-Object { $_.id -and !$_.deletedAt -and $_.publicKey -and $_.keyVersion -gt 0 })
        if ($active.Count -lt 1) { throw 'key' }
        $index = 0
        if ($active.Count -gt 1) {
            for ($i = 0; $i -lt $active.Count; $i++) {
                Write-Host ($i + 1) $active[$i].id
            }
            $index = [int](Read-Host 'Выберите номер устройства из списка') - 1
            if ($index -lt 0 -or $index -ge $active.Count) { throw 'index' }
        }
        $device = $active[$index]
        $sha = [Security.Cryptography.SHA256]::Create()
        try { $digest = $sha.ComputeHash([Convert]::FromBase64String($device.publicKey)) }
        finally { $sha.Dispose() }
        $hex = [BitConverter]::ToString($digest).Replace('-', '')
        Write-Host 'В приложении откройте Settings > Device > Device Key > Key fingerprint'
        Write-Host (($hex -split '(.{4})' | Where-Object { $_ }) -join ':')
        if ((Read-Host 'Сравните все группы с телефоном. При полном совпадении введите YES') -cne 'YES') {
            Write-Host 'Настройка отменена.'
            return
        }
        $stage = 'выбор SIM'
        $sim = Read-Host 'С какой SIM отправлять коды? Введите 1 или 2'
        if ($sim -notmatch '^[12]$') { throw 'SIM' }
        $stage = 'выдача токена с правом отправки SMS'
        $body = @{scopes = @('messages:send'); ttl = 900} | ConvertTo-Json -Compress
        $result = Invoke-RestMethod -Method Post -Uri "$root/auth/token" -Headers $headers -Body $body -ContentType 'application/json' -MaximumRedirection 0 -TimeoutSec 20
        if ($result.access_token -notmatch '^[\w-]+\.[\w-]+\.[\w-]+$') { throw 'token' }
        if ([string]::IsNullOrWhiteSpace($result.refresh_token)) { throw 'refresh' }
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $json = @{
            refreshToken = [string]$result.refresh_token
            storageKey = [Convert]::ToBase64String($bytes)
            id = [string]$device.id
            keyVersion = [int]$device.keyVersion
            publicKey = [string]$device.publicKey
            simNumber = [int]$sim
            token = [string]$result.access_token
        } | ConvertTo-Json -Compress
        $stage = 'копирование конфигурации'
        Write-Host 'Первый токен действует до (далее автоматическое обновление)' $result.expires_at
        Write-Host 'Откройте Supabase > Edge Functions > Secrets и добавьте VEMONTES_SMSGATE.'
        [void](Read-Host 'Нажмите Enter, чтобы скопировать значение в буфер')
        Set-Clipboard -Value $json
        [void](Read-Host 'Вставьте значение в Supabase, сохраните и нажмите Enter для очистки буфера')
    } catch {
        Write-Warning ("Не удалось завершить этап «" + $stage + "». Проверьте связь, версию приложения и введённые данные.")
    } finally {
        if ($password) { $password.Dispose() }
        if ($json -and (([string](Get-Clipboard -Raw)).Trim() -eq $json)) { Set-Clipboard -Value ' ' }
    }
}
