// A stand-in for ClamAV's clamd for the tests: it speaks the same INSTREAM protocol ("zINSTREAM\0", length-prefixed
// chunks, a zero-length chunk at the end) and answers "stream: OK" or "stream: <name> FOUND".
// It reports a virus when the file contains MARKER (the real EICAR test string is not used: the antivirus on a
// developer's computer would quarantine the test files).
import net from "net";

export const MARKER = "SAMAALE-TEST-VIRUS-SIGNATURE";

export const startClamdMock = async ({ hang = false } = {}) => {
    const scans = [];
    const server = net.createServer((socket) => {
        let buffer = Buffer.alloc(0), command = null;
        const body = [];
        socket.on("data", (chunk) => {
            buffer = Buffer.concat([buffer, chunk]);
            if (command === null) {
                const end = buffer.indexOf(0);
                if (end === -1) return;
                command = buffer.subarray(0, end).toString();
                buffer = buffer.subarray(end + 1);
                if (command !== "zINSTREAM") { socket.end("UNKNOWN COMMAND\0"); return; }
            }
            while (buffer.length >= 4) {
                const size = buffer.readUInt32BE(0);
                if (size === 0) {
                    const file = Buffer.concat(body);
                    scans.push(file.length);
                    if (hang) return;
                    socket.end(file.includes(MARKER) ? "stream: Samaale.Test.Virus FOUND\0" : "stream: OK\0");
                    buffer = Buffer.alloc(0);
                    return;
                }
                if (buffer.length < 4 + size) return;
                body.push(buffer.subarray(4, 4 + size));
                buffer = buffer.subarray(4 + size);
            }
        });
        socket.on("error", () => {});
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return { port: server.address().port, scans, close: () => new Promise((resolve) => server.close(resolve)) };
};
