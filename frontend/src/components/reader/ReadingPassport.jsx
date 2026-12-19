import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchReadingPassport, saveReadingPassport } from '../../lib/reading-passport';
import { fmtDate, fmtTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

function NoteText({ note }) {
  return (
    <div className="flex flex-col gap-2">
      {note.page !== null && <span className="text-sm text-primary font-semibold">Trang {note.page}</span>}
      <p className="whitespace-pre-wrap break-words text-on-surface">{note.text || 'Chưa có ghi chú cho lượt mượn này.'}</p>
      {note.updatedAt && <p className="text-xs text-on-surface-variant">Ghi chú cập nhật: {fmtTime(note.updatedAt)}</p>}
    </div>
  );
}

function PassportDialog({ item, view, onClose, onSaved }) {
  const toast = useToast();
  const dialog = useRef(null);
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [draft, setDraft] = useState({ note: '', page: '' });
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    fetchReadingPassport(item.loanItemId)
      .then((data) => {
        if (!active) return;
        setState({ loading: false, error: '', data });
        setDraft({ note: data.note.text, page: data.note.page ?? '' });
      })
      .catch((error) => { if (active) setState({ loading: false, error: error.message, data: null }); });
    return () => { active = false; };
  }, [item.loanItemId, reload]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    dialog.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const targets = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled)')];
      const first = targets[0]; const last = targets[targets.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previouslyFocused?.focus(); };
  }, [onClose]);

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    const page = draft.page === '' ? null : Number(draft.page);
    if (page !== null && (!Number.isInteger(page) || page < 1 || page > 2147483647)) {
      setState((old) => ({ ...old, error: 'Số trang phải là số nguyên dương hoặc để trống.' }));
      return;
    }
    setSaving(true);
    setState((old) => ({ ...old, error: '' }));
    try {
      const data = await saveReadingPassport(item.loanItemId, draft.note, page);
      setState({ loading: false, error: '', data });
      setDraft({ note: data.note.text, page: data.note.page ?? '' });
      onSaved(data);
      toast('Đã lưu ghi chú cá nhân');
    } catch (error) {
      setState((old) => ({ ...old, error: error.message }));
    } finally { setSaving(false); }
  };

  const { data } = state;
  return (
    <div className="fixed inset-0 z-[95] bg-black/50 flex items-center justify-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Hộ chiếu đọc sách"
        className="bg-surface-container-lowest rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto text-left">
        <header className="p-5 border-b border-surface-container flex justify-between items-start gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Hộ chiếu đọc sách</p>
            <h2 className="font-headline-md text-headline-md text-on-surface mt-1">{item.title}</h2>
            <p className="text-sm text-on-surface-variant mt-1">Ghi chú riêng, chỉ bạn xem và chỉnh sửa.</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Đóng hộ chiếu" className="p-1 rounded-sm hover:bg-surface-container disabled:opacity-50">
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>
        <div className="p-5 flex flex-col gap-4">
          {state.loading && <p role="status" className="text-on-surface-variant">Đang mở hộ chiếu…</p>}
          {state.error && <div role="alert" className="bg-error-container text-on-error-container rounded-lg p-3 text-sm">
            <p>{state.error}</p>
            {!data && <button type="button" className="underline mt-2" onClick={() => { setState({ loading: true, error: '', data: null }); setReload((n) => n + 1); }}>Thử lại</button>}
          </div>}
          {data && view === 'stamp' && (data.stamp ? (
            <article className="rounded-xl border-2 border-dashed border-secondary bg-secondary-container/30 p-5 flex flex-col gap-4" aria-label="Con dấu hoàn thành">
              <div className="flex gap-3 items-center text-secondary">
                <span className="material-symbols-outlined text-[40px]">verified</span>
                <div><p className="text-xs tracking-wider uppercase">Hộ chiếu đọc sách</p><h3 className="font-headline-md text-headline-md">Dấu hoàn thành</h3></div>
              </div>
              <h4 className="font-semibold text-lg text-on-surface">{data.stamp.title}</h4>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div><dt className="text-on-surface-variant">Ngày mượn</dt><dd className="font-semibold">{fmtDate(data.stamp.loanedAt)}</dd></div>
                <div><dt className="text-on-surface-variant">Ngày trả thực tế</dt><dd className="font-semibold">{fmtTime(data.stamp.returnedAt)}</dd></div>
              </dl>
              <div className="border-t border-secondary/30 pt-3"><NoteText note={data.stamp.note} /></div>
            </article>
          ) : <p>Cuốn sách này chưa có ngày trả thực tế để mở con dấu.</p>)}
          {data && view === 'previous' && (data.previous ? (
            <article className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-3">
              <h3 className="font-semibold text-primary">Ghi chú lần trước</h3>
              <p className="text-sm text-on-surface-variant">Lượt mượn ngày {fmtDate(data.previous.loanedAt)}</p>
              <NoteText note={data.previous.note} />
              <p className="text-xs text-on-surface-variant">Ghi chú này thuộc lượt mượn trước. Lượt hiện tại được lưu riêng.</p>
            </article>
          ) : <p>Chưa có ghi chú ở lần mượn trước.</p>)}
          {data && view === 'note' && <form onSubmit={save} className="flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-semibold">Một điều bạn muốn nhớ
              <textarea autoFocus value={draft.note} onChange={(e) => setDraft((old) => ({ ...old, note: e.target.value }))}
                maxLength={4000} rows={6} disabled={saving} placeholder="Một ý tưởng, câu nói hay điều bạn khám phá được…"
                className="w-full rounded-lg border border-outline-variant bg-surface p-3 text-on-surface font-normal resize-y" />
            </label>
            <div className="flex items-end justify-between gap-3">
              <label className="flex flex-col gap-2 text-sm font-semibold">Số trang (không bắt buộc)
                <input type="number" min="1" max="2147483647" step="1" value={draft.page} disabled={saving}
                  onChange={(e) => setDraft((old) => ({ ...old, page: e.target.value }))}
                  className="w-40 rounded-lg border border-outline-variant bg-surface p-2 font-normal" />
              </label>
              <span className="text-xs text-on-surface-variant">{draft.note.length}/4000 ký tự</span>
            </div>
            {data.note.updatedAt && <p className="text-xs text-on-surface-variant">Đã lưu: {fmtTime(data.note.updatedAt)}</p>}
            <button type="submit" disabled={saving} className="self-end rounded-sm px-4 h-10 bg-primary-container text-on-primary text-sm font-semibold disabled:opacity-50">
              {saving ? 'Đang lưu…' : 'Lưu ghi chú'}
            </button>
          </form>}
        </div>
      </section>
    </div>
  );
}

export default function ReadingPassport({ item, stamp = false }) {
  const [view, setView] = useState(null);
  const [previous, setPrevious] = useState(null);
  const close = useCallback(() => setView(null), []);
  useEffect(() => {
    if (stamp) return;
    let active = true;
    fetchReadingPassport(item.loanItemId)
      .then((data) => { if (active) setPrevious(data.previous); })
      .catch(() => { /* The dialog shows a retry action if the request still fails when opened. */ });
    return () => { active = false; };
  }, [item.loanItemId, stamp]);
  return (
    <div className="flex flex-wrap items-center gap-2" data-reading-passport={item.loanItemId}>
      <button type="button" onClick={() => setView(stamp ? 'stamp' : 'note')}
        className="inline-flex items-center gap-1.5 rounded-sm border border-primary-container/30 px-3 py-2 text-primary text-sm font-semibold hover:bg-primary-fixed">
        <span className="material-symbols-outlined text-[18px]">{stamp ? 'verified' : 'edit_note'}</span>
        {stamp ? 'Mở con dấu' : 'Ghi lại một điều'}
      </button>
      {!stamp && previous && <button type="button" onClick={() => setView('previous')} className="text-sm text-primary underline underline-offset-2">Xem ghi chú lần trước</button>}
      {view && <PassportDialog item={item} view={view} onClose={close} onSaved={(data) => setPrevious(data.previous)} />}
    </div>
  );
}
