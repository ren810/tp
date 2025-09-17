# Netflix Clone - Start All Services
Write-Host "🎬 Starting Netflix Clone Full Stack Application..." -ForegroundColor Cyan

# Kill any existing Node processes to avoid conflicts
Write-Host "🧹 Cleaning up existing processes..." -ForegroundColor Yellow
try {
    Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue
    Start-Sleep 2
} catch {
    # Ignore errors if no processes found
}

# Function to check if port is available
function Test-Port {
    param([int]$Port)
    try {
        $connection = New-Object System.Net.Sockets.TcpClient
        $connection.Connect("localhost", $Port)
        $connection.Close()
        return $true
    }
    catch {
        return $false
    }
}

# Start Backend
Write-Host "🚀 Starting Backend (port 5000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\riyan\OneDrive\Desktop\exam\netflix-backend'; npm run dev" -WindowStyle Normal

# Wait for backend to start
Write-Host "⏳ Waiting for backend to start..." -ForegroundColor Yellow
$backendReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep 1
    if (Test-Port 5000) {
        $backendReady = $true
        break
    }
    Write-Host "." -NoNewline -ForegroundColor Gray
}

if ($backendReady) {
    Write-Host "`n✅ Backend started successfully!" -ForegroundColor Green
} else {
    Write-Host "`n❌ Backend failed to start" -ForegroundColor Red
}

# Start Frontend  
Write-Host "🎨 Starting Frontend (port 5173)..." -ForegroundColor Blue
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\riyan\OneDrive\Desktop\exam\frontend'; npm run dev" -WindowStyle Normal

# Wait for frontend to start
Write-Host "⏳ Waiting for frontend to start..." -ForegroundColor Yellow
$frontendReady = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep 1
    if (Test-Port 5173) {
        $frontendReady = $true
        break
    }
    Write-Host "." -NoNewline -ForegroundColor Gray
}

if ($frontendReady) {
    Write-Host "`n✅ Frontend started successfully!" -ForegroundColor Green
} else {
    Write-Host "`n❌ Frontend failed to start" -ForegroundColor Red
}

Write-Host ""
Write-Host "✅ Services Starting:" -ForegroundColor Green
Write-Host "   🎬 Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "   🔧 Backend:  http://localhost:5000" -ForegroundColor Magenta
Write-Host "   📊 Admin:    http://localhost:5173/admin" -ForegroundColor Yellow
Write-Host ""
Write-Host "🔍 To test the connection:" -ForegroundColor White
Write-Host "   curl http://localhost:5000/health" -ForegroundColor Gray
Write-Host ""
Write-Host "Press any key to open browser..." -ForegroundColor Green
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Open browser
Start-Process "http://localhost:5173"