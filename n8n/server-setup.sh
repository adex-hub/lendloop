#!/bin/sh
# Runs once, when the server is created (Ubuntu 24.04).
set -eu
export DEBIAN_FRONTEND=noninteractive

# Spare memory on disk, for short peaks.
fallocate -l 1G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo "/swapfile none swap sw 0 0" >> /etc/fstab

apt-get update
apt-get install -y docker.io docker-compose-v2 unattended-upgrades
systemctl enable --now docker
usermod -aG docker ubuntu

# Security updates install by themselves, and restart the server at 3:00 (server
# time) when they need to.
cat > /etc/apt/apt.conf.d/52lendloop <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "03:00";
CONF

install -d -o ubuntu -g ubuntu /home/ubuntu/lendloop
touch /home/ubuntu/lendloop/ready
