// One job per message: {module, args, files, env, stdin, want}. Output goes back as it comes; `want` names a file to return.
importScripts('wasi.js');
onmessage = async ({ data: job }) => {
  const from = performance.now();
  const wasi = new Wasi({ ...job, write: (fd, bytes) => postMessage({ fd, bytes }) });
  try {
    const code = await wasi.start(job.module);
    postMessage({ done: true, code, ms: performance.now() - from, memory: wasi.memory.buffer.byteLength,
                  file: job.want ? wasi.read(job.want) : null });
  } catch (e) {
    postMessage({ done: true, code: -1, error: String(e), ms: performance.now() - from });
  }
};
