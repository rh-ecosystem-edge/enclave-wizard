import fs from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function makeHttpsConfig(): { key: Buffer; cert: Buffer } | undefined {
	const certFile = process.env.VITE_TLS_CERT || "";
	const keyFile = process.env.VITE_TLS_KEY || "";
	if (
		!fs.existsSync(certFile) ||
		!fs.existsSync(keyFile) ||
		Boolean(process.env.VITE_HTTP)
	) {
		return undefined;
	}

	return {
		key: fs.readFileSync(keyFile),
		cert: fs.readFileSync(certFile),
	};
}

export default defineConfig((_env) => {
	const devPort = Number(process.env.VITE_PORT || 3080);
	const proxyTarget = process.env.API_PROXY_TARGET || "https://127.0.0.1:3443";
	const https = makeHttpsConfig();
	return {
		plugins: [react()],
		server: {
			port: devPort,
			strictPort: true,
			https,
			hmr: {
				clientPort: devPort,
				protocol: https ? "wss" : "ws",
			},
			proxy: {
				"/api/v1": {
					target: proxyTarget,
					changeOrigin: true,
					secure: false,
				},
				"/openapi.json": {
					target: proxyTarget,
					changeOrigin: true,
					secure: false,
				},
			},
		},
	};
});
