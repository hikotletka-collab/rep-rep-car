import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { NotebookBlock } from '../types';

const inks = ['#1f1a14', '#f5f2ea', '#b3261e', '#d9822b', '#2e7d4f', '#2563eb', '#8b3fd1', '#e0529c'];
const noise = 'АБВГДЖЗИКЛМНПРСТФХЦЧШЭЮЯ0123456789#$%&@?!<>/\\*+=';
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

// Пропускаются только теги форматирования: текст может прийти из чужой резервной копии.
function clean(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node: Node): string => {
    if (node.nodeType === 3) return escape(node.textContent || '');
    if (!(node instanceof HTMLElement)) return '';
    const tag = node.tagName.toLowerCase();
    const inner = [...node.childNodes].map(walk).join('');
    if (tag === 'br') return '<br>';
    if (tag === 'body') return inner;
    if (tag === 'span' && /^(spoiler|secret)$/.test(node.className)) return `<span class="${node.className}">${inner}</span>`;
    const styles = [
      ['color', node.getAttribute('color') || node.style.color], ['font-weight', node.style.fontWeight],
      ['font-style', node.style.fontStyle], ['text-decoration-line', node.style.textDecorationLine],
    ].filter(([, value]) => value).map(([name, value]) => `${name}:${value!.replace(/[^#\w(),. %-]/g, '')}`).join(';');
    const styled = styles ? `<span style="${styles}">${inner}</span>` : inner;
    return ['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'div', 'p'].includes(tag) ? `<${tag}>${styled}</${tag}>` : styled;
  };
  return walk(doc.body);
}

interface Props { block: NotebookBlock; color: string; onChange: (updates: Partial<NotebookBlock>) => void }

export function RichNote({ block, color, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(!block.content);
  const html = block.html ?? escape(block.content || '');

  // Содержимое задаётся только при смене режима, чтобы курсор не прыгал при наборе.
  useEffect(() => {
    const el = box.current!;
    el.innerHTML = clean(html);
    if (editing) return;
    const secrets = [...el.querySelectorAll<HTMLElement>('.secret')].map((node) => ({ node, text: (node.textContent || '').replace(/\u200B/g, '') }));
    if (!secrets.length) return;
    let visible = true;
    const shuffle = () => {
      if (!visible || document.hidden) return;
      secrets.forEach(({ node, text }) => {
        if (!node.classList.contains('open')) node.textContent = text.replace(/\S/g, () => noise[Math.floor(Math.random() * noise.length)]);
      });
    };
    shuffle();
    // Буквы бегут только пока запись на экране.
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    watcher.observe(el);
    const timer = window.setInterval(shuffle, 140);
    el.onclick = (event) => {
      const found = secrets.find((s) => s.node === (event.target as HTMLElement).closest('.secret'));
      if (found) { found.node.classList.add('open'); found.node.textContent = found.text; }
    };
    return () => { window.clearInterval(timer); watcher.disconnect(); el.onclick = null; };
  }, [editing]);

  // Какие кнопки сейчас включены в месте, где стоит курсор.
  const [active, setActive] = useState<string[]>([]);
  const hiddenAt = () => {
    const node = window.getSelection()?.anchorNode;
    const found = (node?.nodeType === 3 ? node.parentElement : node as Element | null)?.closest('.spoiler, .secret');
    return found && box.current?.contains(found) ? found : null;
  };
  const refresh = () => {
    if (!box.current?.contains(window.getSelection()?.anchorNode ?? null)) return;
    const on = ['bold', 'italic', 'underline', 'strikeThrough'].filter((name) => document.queryCommandState(name));
    const hidden = hiddenAt();
    setActive(hidden ? [...on, hidden.className] : on);
  };
  useEffect(() => {
    if (!editing) return;
    document.addEventListener('selectionchange', refresh);
    return () => document.removeEventListener('selectionchange', refresh);
  }, [editing]);

  const tap = (event: MouseEvent) => {
    if (editing) return;
    const hidden = (event.target as HTMLElement).closest('.spoiler, .secret');
    if (hidden?.classList.contains('spoiler') && !hidden.classList.contains('open')) { hidden.classList.add('open'); return; }
    if (hidden?.classList.contains('secret')) return; // открывается нажатием
    setEditing(true);
    requestAnimationFrame(() => box.current?.focus());
  };

  const save = () => onChange({ html: box.current!.innerHTML, content: box.current!.innerText });
  const command = (name: string, value?: string) => { document.execCommand(name, false, value); save(); refresh(); };
  const hide = (kind: 'spoiler' | 'secret') => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !box.current!.contains(selection.anchorNode)) return;
    const inside = hiddenAt();
    const range = selection.getRangeAt(0);
    const caret = (node: Node, offset: number) => { range.setStart(node, offset); range.collapse(true); selection.removeAllRanges(); selection.addRange(range); };
    if (inside && range.collapsed) {
      // Выключение: дальше пишем обычным текстом, уже вне скрытого куска.
      let tail = inside.nextSibling;
      if (tail?.nodeType !== 3 || !tail.textContent?.startsWith('\u200B')) { tail = document.createTextNode('\u200B'); inside.after(tail); }
      caret(tail, 1);
    } else if (inside) {
      inside.replaceWith(document.createTextNode(inside.textContent || ''));
    } else {
      const span = document.createElement('span');
      span.className = kind;
      span.textContent = range.collapsed ? '\u200B' : range.toString();
      range.deleteContents();
      range.insertNode(span);
      caret(span.firstChild!, span.textContent!.length);
    }
    save();
    refresh();
  };

  const button = (label: React.ReactNode, title: string, action: () => void, state = '') => (
    <button type="button" aria-label={title} title={title} aria-pressed={active.includes(state)} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={action}>{label}</button>
  );

  return (
    <>
      {editing && (
        <div className="rich-bar">
          {button(<b>Ж</b>, 'Жирный', () => command('bold'), 'bold')}
          {button(<i>К</i>, 'Курсив', () => command('italic'), 'italic')}
          {button(<u>Ч</u>, 'Подчёркнутый', () => command('underline'), 'underline')}
          {button(<s>З</s>, 'Зачёркнутый', () => command('strikeThrough'), 'strikeThrough')}
          {button('▒', 'Спойлер', () => hide('spoiler'), 'spoiler')}
          {button('⌗', 'Засекретить: открывается нажатием', () => hide('secret'), 'secret')}
          {button('A−', 'Меньше шрифт', () => onChange({ fontSize: Math.max(9, (block.fontSize || 13) - 2) }))}
          {button('A+', 'Больше шрифт', () => onChange({ fontSize: Math.min(32, (block.fontSize || 13) + 2) }))}
          {inks.map((ink) => <span key={ink}>{button(<i className="ink" style={{ background: ink }} />, `Цвет ${ink}`, () => command('foreColor', ink))}</span>)}
        </div>
      )}
      <div ref={box} className={`rich${editing ? ' editing' : ''}`} contentEditable={editing} suppressContentEditableWarning role="textbox" aria-label="Запись"
        data-empty="Запись…" style={{ color, fontSize: block.fontSize || 13 }} onClick={tap} onInput={() => { save(); refresh(); }}
        onBlur={() => { if (!box.current!.innerText.trim()) return; save(); setEditing(false); }} />
    </>
  );
}
