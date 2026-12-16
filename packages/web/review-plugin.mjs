/** Vendored from frontend-ai-review-kit — do not edit casually; sync from upstream when upgrading. */
import { appendFile, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export function reviewPlugin({
  directory = process.env.REVIEW_KIT_DIR || join(homedir(), '.local', 'state', 'frontend-ai-review-kit'),
  endpoint = '/__frontend-ai-review',
  devToken = process.env.REVIEW_KIT_DEV_TOKEN,
} = {}) {

const backlogPath = join(directory, 'backlog.jsonl');
let pendingWrite = Promise.resolve();

function serializeWrite(write) {
  const result = pendingWrite.then(write);
  pendingWrite = result.catch(() => {});
  return result;
}

async function readBacklog() {
  const content = await readFile(backlogPath, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  return content.split('\n').filter(Boolean).map(line => JSON.parse(line));
}

async function replaceBacklog(entries) {
  const temporary = join(directory, `backlog-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, entries.map(entry => JSON.stringify(entry) + '\n').join(''), { mode: 0o600 });
    await rename(temporary, backlogPath);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

function reference(entry) {
  const { id, comment, screen, pagePath, target, createdAt, screenshot } = entry;
  return { id, comment, screen, pagePath, target: target?.label, createdAt, hasCapture: Boolean(screenshot) };
}

function authorized(request) {
  if (typeof devToken !== 'string' || !devToken) return false;
  if (request.headers['x-frontend-ai-review-token'] === devToken) return true;
  const queryToken = new URL(request.url, 'http://localhost').searchParams.get('token');
  return queryToken === devToken;
}

/** Dev-only: some mobile browsers omit Sec-Fetch-Site on same-origin fetch. */
function isSameOriginBrowserRequest(request) {
  const site = request.headers['sec-fetch-site'];
  if (site === 'same-origin') return true;
  if (site === 'same-site') return true;
  if (site && site !== 'none') return false;
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return !site;
}

return {
    name: 'frontend-ai-review-kit',
    configureServer(server) {
      if (devToken) {
        server.config.logger.info(
          `[review-kit] Token desta sessão dev (exporte REVIEW_KIT_DEV_TOKEN para fixar): ${devToken}`,
        );
      } else {
        server.config.logger.warn('[review-kit] Sem REVIEW_KIT_DEV_TOKEN — rotas de revisão desativadas.');
      }
      server.middlewares.use(endpoint, async (request, response) => {
        const reply = (status, body) => {
          response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          response.end(JSON.stringify(body));
        };

        const method = request.method;
        if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
          return reply(405, { error: 'Método indisponível.' });
        }
        if (!authorized(request)) {
          return reply(403, { error: 'Token de revisão inválido ou ausente.' });
        }
        if (!isSameOriginBrowserRequest(request) ||
            (['POST', 'PATCH'].includes(method) && request.headers['content-type'] !== 'application/json')) {
          return reply(403, { error: 'Requisição bloqueada (origem ou Content-Type). Recarregue com ?revisao=1 na mesma URL do vite.' });
        }
        const path = new URL(request.url, 'http://localhost').pathname;
        const entryId = path.match(/^\/([a-f0-9-]{36})$/)?.[1];
        const captureId = path.match(/^\/([a-f0-9-]{36})\/capture$/)?.[1];
        if ((method === 'GET' && path !== '/' && !captureId) ||
            (method === 'POST' && path !== '/') ||
            (['PATCH', 'DELETE'].includes(method) && !entryId)) {
          return reply(404, { error: 'Anotação não encontrada.' });
        }

        try {
          if (method === 'GET') {
            const entries = await readBacklog();
            if (captureId) {
              const filename = `captures/${captureId}.jpg`;
              if (!entries.some(entry => entry.id === captureId && entry.screenshot === filename)) {
                return reply(404, { error: 'Captura não encontrada.' });
              }
              const image = await readFile(join(directory, filename)).catch(error => {
                if (error.code === 'ENOENT') return null;
                throw error;
              });
              if (!image) return reply(404, { error: 'Captura não encontrada.' });
              response.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
              return response.end(image);
            }
            return reply(200, { entries: entries.filter(entry => !entry.projectReference).map(reference) });
          }
          let note;
          if (method !== 'DELETE') {
            let body = '';
            for await (const chunk of request) {
              body += chunk;
              if (Buffer.byteLength(body) > 3 * 1024 * 1024) {
                return reply(413, { error: 'Anotação muito grande.' });
              }
            }
            note = JSON.parse(body);
            const archiving = method === 'PATCH' && typeof note?.projectReference === 'string'
              && note.projectReference.trim() && note.projectReference.length <= 300;
            if (!archiving && (typeof note?.comment !== 'string' || !note.comment.trim() || note.comment.length > 3000)) {
              return reply(400, { error: 'Informe um comentário de até 3.000 caracteres.' });
            }
          }
          if (entryId) {
            return await serializeWrite(async () => {
              const entries = await readBacklog();
              const index = entries.findIndex(entry => entry.id === entryId);
              if (index === -1) return reply(404, { error: 'Anotação não encontrada.' });
              if (entries[index].projectReference) return reply(409, { error: 'Anotação já encaminhada.' });
              if (method === 'PATCH') {
                if (typeof note.projectReference === 'string' && note.projectReference.trim() && note.projectReference.length <= 300) {
                  entries[index].projectReference = note.projectReference.trim();
                  entries[index].archivedAt = new Date().toISOString();
                } else {
                  entries[index].comment = note.comment.trim();
                }
                entries[index].updatedAt = new Date().toISOString();
                await replaceBacklog(entries);
                return reply(200, reference(entries[index]));
              }
              const [removed] = entries.splice(index, 1);
              await replaceBacklog(entries);
              if (removed.screenshot === `captures/${entryId}.jpg`) {
                await unlink(join(directory, removed.screenshot)).catch(() => {});
              }
              reply(200, { id: entryId });
            });
          }
          const id = randomUUID();
          const image = note.image || '';
          if (typeof image !== 'string' || (image && !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))) {
            return reply(400, { error: 'Captura inválida.' });
          }
          const screenshot = image ? Buffer.from(image.slice('data:image/jpeg;base64,'.length), 'base64') : null;
          if (screenshot && (screenshot.length < 4 || screenshot[0] !== 0xff || screenshot[1] !== 0xd8 ||
              screenshot.at(-2) !== 0xff || screenshot.at(-1) !== 0xd9)) {
            return reply(400, { error: 'Captura inválida.' });
          }
          const entry = {
            comment: note.comment.trim(), screen: note.screen, target: note.target,
            pagePath: typeof note.pagePath === 'string' ? note.pagePath.slice(0, 512) : undefined,
            viewport: note.viewport, strokes: note.strokes,
            id, screenshot: screenshot ? `captures/${id}.jpg` : null, createdAt: new Date().toISOString(),
          };
          await mkdir(directory, { recursive: true, mode: 0o700 });
          const screenshotPath = screenshot ? join(directory, entry.screenshot) : null;
          if (screenshotPath) {
            await mkdir(join(directory, 'captures'), { recursive: true, mode: 0o700 });
            await writeFile(screenshotPath, screenshot, { mode: 0o600, flag: 'wx' });
          }
          try {
            await serializeWrite(() => appendFile(backlogPath, JSON.stringify(entry) + '\n', { mode: 0o600 }));
          } catch (error) {
            if (screenshotPath) await unlink(screenshotPath).catch(() => {});
            throw error;
          }
          reply(201, reference(entry));
        } catch (error) {
          reply(error instanceof SyntaxError ? 400 : 500, { error: 'Não foi possível salvar a anotação.' });
        }
      });
    },
};
}
