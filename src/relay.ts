import { createConnection, createServer, type Socket } from "node:net";

// Forward HTTP and HMR WebSockets without exposing every network adapter.
export async function openRelay(address: string, port: number, localPort = port) {
	const sockets = new Set<Socket>();
	const server = createServer((client) => {
		const upstream = createConnection({ host: "127.0.0.1", port: localPort });
		const close = () => {
			client.destroy();
			upstream.destroy();
			sockets.delete(client);
		};
		sockets.add(client);
		for (const socket of [client, upstream]) {
			socket.on("error", close);
			socket.once("close", close);
		}
		client.pipe(upstream).pipe(client);
	});
	await new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		server.listen(port, address, () => resolve());
	});
	return () => {
		server.close();
		for (const socket of sockets) socket.destroy();
	};
}
