# Test Netflix Clone API Endpoints
Write-Host "🧪 Testing Netflix Clone API..." -ForegroundColor Cyan

$baseUrl = "http://localhost:5000"

# Test 1: Health Check
Write-Host "`n1. Testing Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/health" -Method GET
    if ($response.status -eq "OK") {
        Write-Host "✅ Health Check: PASSED" -ForegroundColor Green
        Write-Host "   Status: $($response.status)" -ForegroundColor Gray
        Write-Host "   Environment: $($response.environment)" -ForegroundColor Gray
    } else {
        Write-Host "❌ Health Check: FAILED" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Health Check: ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Movies Endpoint
Write-Host "`n2. Testing Movies Endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/movies" -Method GET
    if ($response.success) {
        Write-Host "✅ Movies API: PASSED" -ForegroundColor Green
        Write-Host "   Found $($response.data.Count) movies" -ForegroundColor Gray
        if ($response.data.Count -gt 0) {
            Write-Host "   First movie: $($response.data[0].title)" -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ Movies API: FAILED - $($response.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Movies API: ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Authentication Endpoint (Register)
Write-Host "`n3. Testing Registration..." -ForegroundColor Yellow
try {
    $testUser = @{
        email = "test$(Get-Random)@test.com"
        password = "Test123!"
        firstName = "Test"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method POST -Body $testUser -ContentType "application/json"
    if ($response.success) {
        Write-Host "✅ Registration: PASSED" -ForegroundColor Green
        Write-Host "   User created successfully" -ForegroundColor Gray
        $global:testToken = $response.data.tokens.accessToken
        $global:testEmail = ($testUser | ConvertFrom-Json).email
    } else {
        Write-Host "❌ Registration: FAILED - $($response.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Registration: ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Authentication Endpoint (Login)
Write-Host "`n4. Testing Login..." -ForegroundColor Yellow
try {
    $loginData = @{
        email = $global:testEmail
        password = "Test123!"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $loginData -ContentType "application/json"
    if ($response.success) {
        Write-Host "✅ Login: PASSED" -ForegroundColor Green
        Write-Host "   Login successful" -ForegroundColor Gray
    } else {
        Write-Host "❌ Login: FAILED - $($response.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Login: ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Search Movies
Write-Host "`n5. Testing Movie Search..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/movies?search=test&limit=5" -Method GET
    if ($response.success) {
        Write-Host "✅ Movie Search: PASSED" -ForegroundColor Green
        Write-Host "   Search returned $($response.data.Count) results" -ForegroundColor Gray
    } else {
        Write-Host "❌ Movie Search: FAILED - $($response.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Movie Search: ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

# Test 6: Admin Endpoint (if available)
Write-Host "`n6. Testing Admin Stats..." -ForegroundColor Yellow
try {
    if ($global:testToken) {
        $headers = @{
            'Authorization' = "Bearer $global:testToken"
            'Content-Type' = 'application/json'
        }
        $response = Invoke-RestMethod -Uri "$baseUrl/api/admin/stats" -Method GET -Headers $headers
        if ($response.success) {
            Write-Host "✅ Admin Stats: PASSED" -ForegroundColor Green
            Write-Host "   Stats retrieved successfully" -ForegroundColor Gray
        } else {
            Write-Host "⚠️ Admin Stats: LIMITED ACCESS (expected for non-admin)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "⚠️ Admin Stats: SKIPPED (no token)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️ Admin Stats: LIMITED ACCESS (expected for non-admin)" -ForegroundColor Yellow
}

Write-Host "`n🏁 API Testing Complete!" -ForegroundColor Cyan
Write-Host "✅ If most tests passed, your backend is working correctly!" -ForegroundColor Green
Write-Host "🌐 Your app should be accessible at:" -ForegroundColor White
Write-Host "   Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "   Backend:  http://localhost:5000" -ForegroundColor Magenta