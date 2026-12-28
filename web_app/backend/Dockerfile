FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

WORKDIR /app

# Install system dependencies for media/CV plus compilers/runtimes for the built-in IDE
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libsndfile1 \
    libgl1 \
    libglib2.0-0 \
    gcc \
    g++ \
    default-jdk-headless \
    nodejs \
    npm \
    golang-go \
    rustc \
    php-cli \
    ruby \
    lua5.4 \
    perl \
    mono-mcs \
    mono-runtime \
    r-base-core \
    bash \
    sqlite3 \
    && npm install -g typescript \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p uploads/temp

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
