FROM python:3.14-slim

WORKDIR /app

COPY requirements.txt .

# Update OS packages to pick up security fixes, then clean apt cache
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Ensure latest packaging tools then install Python deps
RUN pip install --no-cache-dir --upgrade pip setuptools wheel \
    && pip install --no-cache-dir -r requirements.txt

COPY app.py .

EXPOSE 8001

CMD ["python", "app.py"]