/** Vendored from frontend-ai-review-kit — do not edit casually; sync from upstream when upgrading. */
import React, { useEffect, useRef, useState } from 'react';
import {
  buildScreenContext,
  elementLabel,
  formatContextLines,
  isValidJpegDataUrl,
  shrinkJpegDataUrl,
  prepareClonedDocumentForHtml2canvas,
} from './review-context';
import {
  REVIEW_LAUNCH_DRAG_THRESHOLD_PX,
  REVIEW_LAUNCH_MARGIN_PX,
  clampLaunchPosition,
  defaultLaunchPosition,
  parseLaunchPosition,
  reviewLaunchStorageKey,
} from './review-launch-position';
import './review-kit.css';

function screenContext(rootSelector) {
  return buildScreenContext(rootSelector);
}

async function apiErrorMessage(response) {
  try {
    const body = await response.json();
    if (typeof body?.error === 'string' && body.error.trim()) return body.error.trim();
  } catch {
    /* ignore */
  }
  if (response.status === 403) {
    return 'Acesso negado à API de revisão (token ou origem). Reinicie o vite dev e recarregue a página.';
  }
  if (response.status === 413) return 'Captura grande demais. Tente de novo em uma tela menor ou sem teclado aberto.';
  if (response.status === 400) return 'Dados inválidos (comentário ou captura).';
  return 'Erro ao comunicar com o servidor de revisão.';
}

function appRoot(rootSelector) {
  return document.querySelector(rootSelector) || document.querySelector('#root');
}

function bounds(element) {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

function elementReference(element) {
  const stableCandidates = [
    element.hasAttribute('data-review-id') ? `[data-review-id="${CSS.escape(element.getAttribute('data-review-id'))}"]` : '',
    element.id ? `#${CSS.escape(element.id)}` : '',
  ];
  const stableSelector = stableCandidates.find(selector =>
    selector && document.querySelectorAll(selector).length === 1
  );
  if (stableSelector) return { selector: stableSelector, selectorKind: 'stable' };

  const segments = [];
  for (let node = element; node?.parentElement; node = node.parentElement) {
    const index = Array.from(node.parentElement.children).indexOf(node) + 1;
    segments.unshift(`${CSS.escape(node.localName)}:nth-child(${index})`);
  }
  return { selector: 'html > ' + segments.join(' > '), selectorKind: 'structural' };
}

function isReviewKitNode(element) {
  return Boolean(element?.closest?.('.review-kit'));
}

export function ReviewKit({
  rootSelector = '#root',
  endpoint = '/__frontend-ai-review',
  devToken = import.meta.env.VITE_REVIEW_KIT_DEV_TOKEN ?? '',
}) {
  const authHeaders = devToken ? { 'X-Frontend-Ai-Review-Token': devToken } : {};
  const captureSrc = id =>
    endpoint + '/' + id + '/capture' + (devToken ? '?token=' + encodeURIComponent(devToken) : '');
  const [mode, setMode] = useState('');
  const [draftKind, setDraftKind] = useState('');
  const [hover, setHover] = useState(null);
  const [target, setTarget] = useState(null);
  const [context, setContext] = useState(null);
  const [strokes, setStrokes] = useState([]);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const activeStroke = useRef(null);
  const launchRef = useRef(null);
  const launchDragRef = useRef(null);
  const suppressLaunchClickRef = useRef(false);
  const [launchPos, setLaunchPos] = useState(null);
  const [launchDragging, setLaunchDragging] = useState(false);

  const draftNeedsCapture = draftKind === 'draw' || draftKind === 'comment';

  function viewportSize() {
    const vv = window.visualViewport;
    return {
      width: vv?.width ?? window.innerWidth,
      height: vv?.height ?? window.innerHeight,
      offsetLeft: vv?.offsetLeft ?? 0,
      offsetTop: vv?.offsetTop ?? 0,
    };
  }

  function measureLaunch() {
    const el = launchRef.current;
    if (!el) return null;
    const { width, height } = el.getBoundingClientRect();
    return { width, height };
  }

  function applyLaunchPosition(nextLeft, nextTop) {
    const size = measureLaunch();
    if (!size) return null;
    const vp = viewportSize();
    return clampLaunchPosition(
      nextLeft,
      nextTop,
      size.width,
      size.height,
      vp.width,
      vp.height,
      REVIEW_LAUNCH_MARGIN_PX,
      vp.offsetLeft,
      vp.offsetTop,
    );
  }

  function persistLaunchPosition(coords) {
    try {
      sessionStorage.setItem(
        reviewLaunchStorageKey(window.location.origin, window.location.pathname),
        JSON.stringify(coords),
      );
    } catch {
      /* quota / private mode */
    }
  }

  function syncLaunchToViewport() {
    setLaunchPos(current => {
      if (!current) return current;
      const clamped = applyLaunchPosition(current.left, current.top);
      return clamped ?? current;
    });
  }

  useEffect(() => {
    const el = launchRef.current;
    if (!el) return undefined;

    const vp = viewportSize();
    const { width, height } = el.getBoundingClientRect();
    let initial = null;
    try {
      initial = parseLaunchPosition(
        sessionStorage.getItem(reviewLaunchStorageKey(window.location.origin, window.location.pathname)),
      );
    } catch {
      initial = null;
    }
    const base = initial
      ? clampLaunchPosition(
        initial.left,
        initial.top,
        width,
        height,
        vp.width,
        vp.height,
        REVIEW_LAUNCH_MARGIN_PX,
        vp.offsetLeft,
        vp.offsetTop,
      )
      : defaultLaunchPosition(
        width,
        height,
        vp.width,
        vp.height,
        REVIEW_LAUNCH_MARGIN_PX,
        vp.offsetLeft,
        vp.offsetTop,
      );
    setLaunchPos(base);

    const onResize = () => syncLaunchToViewport();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
    };
  }, []);

  async function openReview() {
    setMode('tools');
    setLoading(true);
    setStatus('');
    try {
      const response = await fetch(endpoint, { headers: authHeaders });
      if (!response.ok) throw new Error();
      setEntries((await response.json()).entries);
    } catch {
      setStatus('Não foi possível carregar o histórico. Feche e reabra para tentar novamente.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (mode === 'note' && !capturing) document.getElementById('review-comment')?.focus();
  }, [mode, capturing]);

  function resetDraft() {
    setEditing(null);
    setComment('');
    setImage('');
    setTarget(null);
    setHover(null);
    setStrokes([]);
    setContext(null);
    setDraftKind('');
  }

  async function remove(entry) {
    if (!window.confirm(`Excluir a anotação ${entry.id.slice(0, 8)}?`)) return;
    setSaving(true);
    try {
      const response = await fetch(endpoint + '/' + entry.id, { method: 'DELETE', headers: authHeaders });
      if (!response.ok) throw new Error();
      setEntries(current => current.filter(item => item.id !== entry.id));
      if (editing === entry.id) { resetDraft(); setMode('tools'); }
      setStatus('Anotação excluída.');
    } catch {
      setStatus('Não foi possível excluir a anotação.');
    } finally {
      setSaving(false);
    }
  }

  async function captureScreenshot() {
    setCapturing(true);
    setStatus('');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const rootEl = appRoot(rootSelector);
      if (!rootEl) {
        setStatus('Área da aplicação não encontrada (#root). Não foi possível capturar.');
        return null;
      }
      const snapshot = screenContext(rootSelector);
      const { width, height, scrollX, scrollY, offsetTop, offsetLeft } = snapshot.viewport;
      const rootRect = rootEl.getBoundingClientRect();
      const canvas = await html2canvas(rootEl, {
        x: Math.max(0, offsetLeft + scrollX - rootRect.left),
        y: Math.max(0, offsetTop + scrollY - rootRect.top),
        scrollX,
        scrollY,
        width,
        height,
        windowWidth: width,
        windowHeight: height,
        scale: Math.min(1, 1920 / Math.max(width, height)),
        logging: false,
        useCORS: true,
        foreignObjectRendering: true,
        backgroundColor: '#ffffff',
        ignoreElements: element => isReviewKitNode(element),
        onclone: clonedDoc => {
          prepareClonedDocumentForHtml2canvas(clonedDoc);
        },
      });
      if (canvas.width < 1 || canvas.height < 1) {
        setStatus('Captura vazia (viewport 0×0). Feche o teclado ou gire a tela e tente de novo.');
        return null;
      }
      let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      if (!isValidJpegDataUrl(dataUrl)) {
        setStatus('A captura gerou imagem inválida. Tente novamente.');
        return null;
      }
      dataUrl = await shrinkJpegDataUrl(dataUrl);
      setContext(snapshot);
      setImage(dataUrl);
      return { dataUrl, snapshot };
    } catch (error) {
      if (import.meta.env.DEV) console.error('[review-kit] captureScreenshot failed', error);
      setStatus('A captura falhou. Use «Tentar captura novamente» ou cancele para voltar sem salvar.');
      return null;
    } finally {
      setCapturing(false);
    }
  }

  async function capture({ openNote = true } = {}) {
    const result = await captureScreenshot();
    if (result && openNote) setMode('note');
    return result;
  }

  function changeMode(next) {
    if (!context) setContext(screenContext(rootSelector));
    setHover(null);
    setStatus('');
    setMode(next);
  }

  function startCommentMode() {
    resetDraft();
    setDraftKind('comment');
    setStatus('');
    void capture({ openNote: true });
  }

  function elementAt(event) {
    const hit = document.elementsFromPoint(event.clientX, event.clientY)
      .find(element => element.closest(rootSelector) && !element.matches(rootSelector));
    const control = hit?.closest('button, a[href], input, select, textarea, [role="button"], [data-review-id]');
    return control?.closest(rootSelector) ? control : hit;
  }

  async function save(event) {
    event.preventDefault();
    if (!comment.trim() || saving || capturing) return;

    let imagePayload = image;
    if (!editing && draftNeedsCapture && !imagePayload) {
      setSaving(true);
      setStatus('Gerando captura antes de salvar…');
      const captured = await captureScreenshot();
      if (!captured?.dataUrl) {
        setStatus('Não foi possível salvar sem a captura da tela.');
        setSaving(false);
        return;
      }
      imagePayload = captured.dataUrl;
    }

    setSaving(true);
    setStatus('');
    try {
      const freshContext = screenContext(rootSelector);
      const result = await fetch(editing ? endpoint + '/' + editing : endpoint, {
        method: editing ? 'PATCH' : 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(editing ? { comment } : {
          ...freshContext,
          target,
          strokes,
          comment,
          image: draftKind === 'point' ? (imagePayload || '') : imagePayload,
        }),
      });
      if (!result.ok) throw new Error(await apiErrorMessage(result));
      const entry = await result.json();
      setEntries(current => editing
        ? current.map(item => item.id === entry.id ? entry : item)
        : [...current, entry]);
      setStatus((editing ? 'Anotação atualizada · ' : 'Anotação salva · ') + entry.id.slice(0, 8));
      resetDraft();
      setMode('tools');
    } catch (error) {
      const detail = error instanceof Error && error.message ? error.message : '';
      setStatus(detail
        ? `Não foi possível salvar: ${detail} O comentário continua aberto para tentar de novo.`
        : 'Não foi possível salvar. O comentário continua aberto para tentar de novo.');
    } finally {
      setSaving(false);
    }
  }

  async function retryCapture() {
    await capture({ openNote: true });
  }

  const busy = loading || saving || capturing;
  const selection = hover || target?.bounds;
  const contextLines = mode === 'note'
    ? formatContextLines(context || screenContext(rootSelector), target)
    : [];
  return <div className="review-kit" onKeyDown={event => {
    if (event.key === 'Escape' && !busy) { resetDraft(); setMode(''); }
  }}>
    {!mode && <button
      ref={launchRef}
      type="button"
      className={'review-launch' + (launchPos ? ' review-launch--positioned' : '')}
      data-dragging={launchDragging ? 'true' : undefined}
      style={launchPos ? { left: launchPos.left, top: launchPos.top } : undefined}
      title="Revisar tela · arraste para reposicionar"
      onClick={event => {
        if (suppressLaunchClickRef.current) {
          event.preventDefault();
          suppressLaunchClickRef.current = false;
          return;
        }
        void openReview();
      }}
      onPointerDown={event => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        const coords = launchPos ?? (() => {
          const el = launchRef.current;
          if (!el) return { left: 0, top: 0 };
          const rect = el.getBoundingClientRect();
          return { left: rect.left, top: rect.top };
        })();
        launchDragRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originLeft: coords.left,
          originTop: coords.top,
          moved: false,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const drag = launchDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved) {
          if (Math.hypot(dx, dy) < REVIEW_LAUNCH_DRAG_THRESHOLD_PX) return;
          drag.moved = true;
          setLaunchDragging(true);
        }
        const clamped = applyLaunchPosition(drag.originLeft + dx, drag.originTop + dy);
        if (clamped) setLaunchPos(clamped);
      }}
      onPointerUp={event => {
        const drag = launchDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        launchDragRef.current = null;
        setLaunchDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        if (drag.moved) {
          suppressLaunchClickRef.current = true;
          setLaunchPos(current => {
            if (current) persistLaunchPosition(current);
            return current;
          });
        }
      }}
      onPointerCancel={event => {
        const drag = launchDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        launchDragRef.current = null;
        setLaunchDragging(false);
      }}
    >Revisar tela</button>}
    {mode && (mode === 'pick' || mode === 'draw' || selection || strokes.length > 0) &&
      <svg className="review-overlay" data-active={mode === 'pick' || mode === 'draw'}
        aria-hidden="true"
        onPointerMove={event => {
          if (mode === 'pick') {
            const element = elementAt(event);
            setHover(element ? bounds(element) : null);
          } else if (activeStroke.current?.pointerId === event.pointerId && activeStroke.current.points.length < 800) {
            activeStroke.current.points.push([event.clientX, event.clientY]);
            setStrokes([...activeStroke.current.previous, [...activeStroke.current.points]]);
          }
        }}
        onPointerDown={event => {
          if (mode === 'pick') {
            const element = elementAt(event);
            if (!element) return;
            setDraftKind('point');
            setTarget({ tag: element.tagName.toLowerCase(), label: elementLabel(element), bounds: bounds(element), ...elementReference(element) });
            setContext(screenContext(rootSelector));
            changeMode('note');
          } else if (mode === 'draw' && !capturing && !activeStroke.current && strokes.length < 8) {
            event.currentTarget.setPointerCapture(event.pointerId);
            const points = [[event.clientX, event.clientY]];
            activeStroke.current = { previous: strokes, pointerId: event.pointerId, points };
            setStrokes([...strokes, [...points]]);
          }
        }}
        onPointerUp={event => {
          const stroke = activeStroke.current;
          if (!stroke || stroke.pointerId !== event.pointerId) return;
          activeStroke.current = null;
          if (stroke.points.length < 2) { setStrokes(stroke.previous); return; }
          setDraftKind('draw');
          setMode('note');
          void capture({ openNote: true });
        }}
        onLostPointerCapture={() => { activeStroke.current = null; }}>
        {selection && <rect {...selection} />}
        {strokes.map((points, index) => <polyline key={index} points={points.map(point => point.join(',')).join(' ')} />)}
      </svg>}
    {mode && <section className="review-panel" aria-label="Revisão de tela">
      {entries.length > 0 && <ol className="review-backlog" aria-label="Anotações salvas">
        {entries.map(entry => <li key={entry.id}>
          <small>{entry.id.slice(0, 8)} · {entry.screen}{entry.pagePath && ` · ${entry.pagePath}`}{entry.target && ` · ${entry.target}`}{entry.hasCapture && ' · com captura'}</small>
          <p>{entry.comment}</p>
          {entry.hasCapture && <img className="review-preview review-thumbnail"
            src={captureSrc(entry.id)}
            alt={'Captura da anotação ' + entry.id.slice(0, 8)} loading="lazy" />}
          <div className="review-actions">
            <button type="button" disabled={busy} onClick={() => {
              resetDraft(); setEditing(entry.id); setComment(entry.comment); setStatus(''); setMode('note');
            }}>Editar</button>
            <button type="button" disabled={busy} onClick={() => remove(entry)}>Excluir</button>
          </div>
        </li>)}
      </ol>}
      <div className="review-actions">
        <button type="button" disabled={busy} aria-pressed={mode === 'pick'} onClick={() => { resetDraft(); changeMode('pick'); }}>Apontar</button>
        <button type="button" disabled={busy} aria-pressed={mode === 'draw'} onClick={() => { resetDraft(); changeMode('draw'); }}>Riscar</button>
        <button type="button" disabled={busy} aria-pressed={mode === 'note' && draftKind === 'comment' && !editing} onClick={startCommentMode}>Comentar</button>
        <button type="button" disabled={busy} onClick={() => { resetDraft(); setMode(''); }}>Fechar</button>
      </div>
      {mode === 'pick' && <p>Clique no elemento que deseja comentar.</p>}
      {mode === 'draw' && <p>Desenhe sobre a tela. Ao soltar, a captura será anexada ao comentário.</p>}
      {capturing && <p>Capturando a tela…</p>}
      {image && <img className="review-preview" src={image} alt="Prévia da captura anexada" />}
      {mode === 'note' && !editing && draftNeedsCapture && !image && !capturing &&
        <button type="button" disabled={busy} onClick={() => void retryCapture()}>Tentar captura novamente</button>}
      {mode === 'note' && contextLines.length > 0 && !editing &&
        <div className="review-context" aria-label="Contexto da anotação">
          {contextLines.map(line => (
            <p key={line.key} className={`review-context__${line.key}`}>{line.text}</p>
          ))}
        </div>}
      {mode === 'note' && <form onSubmit={save}>
        <label htmlFor="review-comment">{editing ? 'Editar comentário' : target?.label ? 'Comentário sobre o elemento' : 'Comentário da tela'}</label>
        <textarea id="review-comment" required maxLength={3000} value={comment}
          onChange={event => setComment(event.target.value)} rows={3} />
        <button disabled={busy || (draftNeedsCapture && !image && capturing)}>{editing ? 'Salvar edição' : 'Salvar no backlog'}</button>
        <button type="button" disabled={busy} onClick={() => { resetDraft(); setMode('tools'); setStatus(''); }}>Cancelar</button>
      </form>}
      <p role="status">{status}</p>
    </section>}
  </div>;
}