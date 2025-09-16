# Netflix Clone Development Starter Script
# This script starts both the backend and frontend development servers

Write-Host "🎬 Starting Netflix Clone Development Environment..." -ForegroundColor Green

# Function to start backend
function Start-Backend {
    Write-Host "🔧 Starting Backend Server..." -ForegroundColor Yellow
    Push-Location "C:/Users/riyan/OneDrive/Desktop/exam/netflix-backend"
    
    # Start backend in background
    Start-Process powershell -ArgumentList "-Command", "cd 'C:/Users/riyan/OneDrive/Desktop/exam/netflix-backend'; npm run dev" -PassThru
    
    Pop-Location
    Start-Sleep -Seconds 3
    Write-Host "✅ Backend Server Started on http://localhost:3000" -ForegroundColor Green
}

# Function to start frontend
function Start-Frontend {
    Write-Host "🎨 Starting Frontend Server..." -ForegroundColor Yellow
    Push-Location "C:/Users/riyan/OneDrive/Desktop/exam/frontend"
    
    # Start frontend in background
    Start-Process powershell -ArgumentList "-Command", "cd 'C:/Users/riyan/OneDrive/Desktop/exam/frontend'; npm run dev" -PassThru
    
    Pop-Location
    Start-Sleep -Seconds 5
    Write-Host "✅ Frontend Server Started on http://localhost:5173" -ForegroundColor Green
}

# Function to check if services are running
function Test-Services {
    Write-Host "🧪 Testing Services..." -ForegroundColor Yellow
    
    try {
        # Test backend health
        $backendResponse = Invoke-RestMethod -Uri "http://localhost:3000/health" -Method Get -TimeoutSec 10
        Write-Host "✅ Backend Health Check: $($backendResponse.message)" -ForegroundColor Green
    } catch {
        Write-Host "❌ Backend Health Check Failed" -ForegroundColor Red
    }
    
    try {
        # Test frontend (just check if port is listening)
        $frontendTest = Test-NetConnection -ComputerName localhost -Port 5173 -InformationLevel Quiet
        if ($frontendTest) {
            Write-Host "✅ Frontend Server is accessible on port 5173" -ForegroundColor Green
        } else {
            Write-Host "❌ Frontend Server not accessible" -ForegroundColor Red
        }
    } catch {
        Write-Host "⚠️  Could not test frontend connection (this is normal if frontend is still starting)" -ForegroundColor Yellow
    }
}

# Main execution
Start-Backend
Start-Frontend

Write-Host ""
Write-Host "🚀 Development Environment Started!" -ForegroundColor Green
Write-Host "📊 Backend API: http://localhost:3000" -ForegroundColor Cyan
Write-Host "🎨 Frontend App: http://localhost:5173" -ForegroundColor Cyan
Write-Host "📋 Backend Health: http://localhost:3000/health" -ForegroundColor Cyan
Write-Host "📚 Backend API Info: http://localhost:3000/api" -ForegroundColor Cyan
Write-Host ""

# Wait a bit for services to fully start
Write-Host "⏳ Waiting for services to fully initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

Test-Services

Write-Host ""
Write-Host "🎉 Both services should be running now!" -ForegroundColor Green
Write-Host "Press Ctrl+C in each terminal window to stop the services." -ForegroundColor Gray
