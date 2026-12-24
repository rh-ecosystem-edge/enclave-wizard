# How to Deploy Enclave Wizard

## Overview

The enclave wizard is deployed inside a VM on a target host as a single
native systemd service:

- **enclave-wizard** — Go binary that serves the HTTP API and the embedded
  React UI (`//go:embed` of `ui/apps/wizard/dist`), with full access to
  enclave configs and host tools (ansible, oc, make)

Delivery is the RPM + single systemd unit only
([ADR-008](../decisions/ADR-008-packaging-and-delivery.md);
[ADR-009](../decisions/ADR-009-remove-nginx-quadlet-path.md)
supersedes ADR-008 §4).

The deployment scripts handle the full lifecycle: build artifacts locally,
boot a Fedora VM on the target host via libvirt, install everything via RPM,
and set up port forwarding so the wizard is accessible externally.

## Prerequisites

**Local machine:**
- podman
- SSH access to the target host

**Target host:**
- libvirt + virt-install + qemu-img
- A `default` network in libvirt
- SSH access as root
- Internet access (to download Fedora Cloud image on first run)

## Quick Start

```bash
# Build everything (UI assets + Go binary + RPM)
make rpm

# Deploy to a target host (boots VM, installs RPM, verifies)
make deploy TARGET=root@myserver.example.com

# Tear down (destroys VM, cleans up port forwarding)
make teardown TARGET=root@myserver.example.com
```

## What Happens During Deployment

1. **Transfer** — The RPM is copied to the target host
2. **VM setup** — A Fedora 42 Cloud VM is booted via libvirt (4GB RAM, 2 vCPUs, 20GB disk) with cloud-init for SSH access and podman
3. **RPM install** — The RPM is copied into the VM and installed. The post-install scriptlet:
   - Installs ORAS
   - Pulls the enclave distribution from `quay.io/edge-infrastructure/enclave`
   - Extracts enclave to `/opt/enclave` and creates config files from examples
   - Opens firewall ports and starts `enclave-wizard.service`
4. **Port forwarding** — iptables rules on the target host forward ports 3001 (HTTP) and 3443 (HTTPS) from the target to the VM
5. **Verification** — The script checks that the API, HTTPS, HTTP→HTTPS redirect, and external access all work

## Accessing the Wizard

After deployment, the wizard is available over HTTPS:

```
https://<target-host>:3443/wizard
```

A self-signed TLS certificate is generated during installation. Accept the browser warning on first visit.

HTTP on port 3001 automatically redirects to HTTPS on 3443.

## SSH into the VM

```bash
ssh -J root@<target-host> wizard@<vm-ip>
```

The VM IP is shown in the deploy output.

## Architecture

```
Your laptop                    Target host                      VM (enclave-wizard-lz)
─────────────                  ──────────────                   ──────────────────────
                               iptables forwards
browser ──── :3443 ──────────► :3443 ─────────────────────────► enclave-wizard (HTTPS :3443)
         (HTTPS)                                                  ├─► /api/v1/* → API handlers
                                                                  └─► /*        → embedded UI

browser ──── :3001 ──────────► :3001 ─────────────────────────► enclave-wizard (:3001)
         (HTTP)                                                   └─► 301 redirect → HTTPS :3443

                                                                enclave-wizard (native systemd)
                                                                  └─► reads/writes /opt/enclave/config/

TLS: self-signed cert generated at /etc/enclave-wizard/tls/
```

## Building the RPM

```bash
make rpm
```

1. Builds UI static assets (`make build-ui` / `yarn build:all` → `ui/apps/wizard/dist`)
2. Cross-compiles the Go binary for linux/amd64 (embeds the UI)
3. Packages everything into an RPM with `rpmbuild`
4. Generates a SHA256 checksum

Output: `out/enclave-wizard-0.0.1-1.fc44.x86_64.rpm`

Verify checksum:
```bash
cd out && sha256sum -c enclave-wizard-*.sha256
```

## Manual RPM Installation

If you want to install the RPM directly on a machine (without the VM):

```bash
scp out/enclave-wizard-*.rpm root@host:/tmp/
ssh root@host "rpm -Uvh /tmp/enclave-wizard-*.rpm"
```

The RPM installs the binary, pulls/extracts enclave, configures firewall,
and starts `enclave-wizard.service`.

To uninstall:
```bash
rpm -e enclave-wizard
```

## Makefile Targets

| Target | Description |
|--------|-------------|
| `make build` | Build UI assets + Go binary (requires local Go + Yarn) |
| `make build-go` | Go binary only (stubs `ui/apps/wizard/dist` if missing) |
| `make build-linux` | Cross-compile Go binary for linux/amd64 |
| `make build-ui` / `cd ui && yarn build:all` | Build Vite static assets into `ui/apps/wizard/dist` |
| `make rpm` | Build RPM package (runs build-linux first) |
| `make deploy TARGET=user@host` | Deploy to target host in a VM |
| `make teardown TARGET=user@host` | Tear down deployment |
| `make test` | Run Go tests |
| `make lint` | Run Go linter |
| `make help` | Full target list (fragments under `hack/make/`) |

## Troubleshooting

**Deployment fails at "Waiting for VM":**
- Check that libvirt's `default` network is active: `virsh net-list` on the target
- Check the VM console: `virsh console enclave-wizard-lz` on the target

**UI not accessible externally:**
- Check iptables forwarding: `iptables -t nat -L PREROUTING -n` on the target
- Check firewall: `firewall-cmd --list-ports` on the target
- Check VM is running: `virsh list` on the target

**Services not starting in the VM:**
```bash
ssh -J root@target wizard@<vm-ip> "sudo journalctl -u enclave-wizard --no-pager -n 30"
```
