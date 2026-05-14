$ErrorActionPreference = "Stop"

# Set these per project. Example: "your-dockerhub-user/your-project-web".
$IMAGE_NAME = $env:DOCKER_IMAGE_NAME
if (-not $IMAGE_NAME) { $IMAGE_NAME = "your-dockerhub-user/your-project-web" }
$TAG = $env:DOCKER_TAG
if (-not $TAG) { $TAG = "latest" }
$LOCAL_IMAGE = $env:DOCKER_LOCAL_IMAGE
if (-not $LOCAL_IMAGE) { $LOCAL_IMAGE = "your-project-web" }

Write-Host "Starting Docker release process..." -ForegroundColor Cyan

# 1. Build the project
Write-Host "Building Docker image..." -ForegroundColor Yellow
docker compose build web
if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed!"
    exit 1
}

# 2. Tag the image
Write-Host "Tagging image..." -ForegroundColor Yellow
if (-not (docker images -q $LOCAL_IMAGE)) {
    Write-Warning "Local image '$LOCAL_IMAGE' not found."
}

docker tag "$LOCAL_IMAGE`:$TAG" "$IMAGE_NAME`:$TAG"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Tagging failed!"
    exit 1
}

# 3. Push to Docker Hub
Write-Host "Pushing to Docker Hub..." -ForegroundColor Yellow
docker push "$IMAGE_NAME`:$TAG"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Push failed!"
    exit 1
}

Write-Host "Successfully pushed to Docker Hub!" -ForegroundColor Green
