import { useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import type { DraftBlock, DraftSpeaker } from './drafts';
import { normalizeText, speakerNameLimit } from './manuscript';
import type { ManuscriptBlock } from './manuscript';

export function newDraftBlock(text = '', speakerId: string | null = null): DraftBlock {
  return { id: crypto.randomUUID(), text, speakerId };
}

export function publicBlocks(blocks: DraftBlock[], speakers: DraftSpeaker[]): ManuscriptBlock[] {
  return blocks.map(block => {
    const speaker = speakers.find(item => item.id === block.speakerId);
    return speaker ? { kind: 'dialogue', text: block.text, speakerName: speaker.name }
      : { kind: 'paragraph', text: block.text };
  });
}

function updateRecentSpeaker(speakers: DraftSpeaker[], speakerId: string | null) {
  if (!speakerId) return speakers;
  return speakers.map(speaker => speaker.id === speakerId ? { ...speaker, lastUsed: Date.now() } : speaker);
}

export function BlockEditor({ blocks, speakers, disabled, onChange, onExit }: {
  blocks: DraftBlock[];
  speakers: DraftSpeaker[];
  disabled: boolean;
  onChange(blocks: DraftBlock[], speakers: DraftSpeaker[]): void;
  onExit(): void;
}) {
  const [name, setName] = useState('');
  const [speakerError, setSpeakerError] = useState('');
  const speakerInput = useRef<HTMLInputElement>(null);
  const registrationBlock = useRef<string | null>(null);
  const composing = useRef(false);
  const pendingFocus = useRef<{ id: string; end?: boolean }>(null);
  const ordered = [...speakers].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (!a.pinned && !b.pinned ? b.lastUsed - a.lastUsed : 0));

  useLayoutEffect(() => {
    const next = pendingFocus.current;
    if (!next) return;
    const input = document.getElementById(`draft-block-${next.id}`);
    if (!(input instanceof HTMLTextAreaElement)) return;
    pendingFocus.current = null;
    input.focus();
    const position = next.end ? input.value.length : 0;
    input.setSelectionRange(position, position);
  }, [blocks]);

  function registerSpeaker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = normalizeText(name).trim();
    if (!clean) {
      setSpeakerError('등장인물 이름을 입력해 주세요.');
      return;
    }
    if (speakers.some(speaker => speaker.name.toLowerCase() === clean.toLowerCase())) {
      setSpeakerError('이미 등록한 등장인물이에요.');
      return;
    }
    const speaker = { id: crypto.randomUUID(), name: clean, pinned: false, lastUsed: 0 };
    const blockId = registrationBlock.current;
    registrationBlock.current = null;
    if (blockId) pendingFocus.current = { id: blockId };
    onChange(blockId ? blocks.map(block => block.id === blockId ? { ...block, speakerId: speaker.id } : block) : blocks,
      [...speakers, speaker]);
    setName('');
    setSpeakerError('');
  }

  function changeSpeaker(block: DraftBlock, speakerId: string | null) {
    onChange(blocks.map(item => item.id === block.id ? { ...item, speakerId } : item),
      block.text.trim() ? updateRecentSpeaker(speakers, speakerId) : speakers);
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>, block: DraftBlock, index: number) {
    if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      onExit();
    } else if (event.key === 'Tab' && !event.currentTarget.value) {
      event.preventDefault();
      if (!ordered.length) {
        registrationBlock.current = block.id;
        speakerInput.current?.focus();
        return;
      }
      const choices = [null, ...ordered.map(speaker => speaker.id)];
      const selected = Math.max(0, choices.indexOf(block.speakerId));
      const next = selected + (event.shiftKey ? -1 : 1);
      changeSpeaker(block, choices[(next + choices.length) % choices.length]);
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const { selectionStart, selectionEnd, value } = event.currentTarget;
      const next = newDraftBlock(value.slice(selectionEnd), block.speakerId);
      const current = { ...block, text: value.slice(0, selectionStart) };
      pendingFocus.current = { id: next.id };
      onChange([...blocks.slice(0, index), current, next, ...blocks.slice(index + 1)], speakers);
    } else if (event.key === 'Backspace' && !block.text && index > 0) {
      event.preventDefault();
      pendingFocus.current = { id: blocks[index - 1].id, end: true };
      onChange(blocks.filter(item => item.id !== block.id), speakers);
    }
  }

  return <>
    <form className="speaker-panel" onSubmit={registerSpeaker} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) registrationBlock.current = null;
    }}>
      <label htmlFor="draft-speaker-name">등장인물</label>
      <div className="speaker-registration">
        <input id="draft-speaker-name" ref={speakerInput} type="text" value={name} maxLength={speakerNameLimit} placeholder="이름 입력"
          disabled={disabled} onChange={event => { setName(event.target.value); setSpeakerError(''); }} />
        <button className="button" type="submit" disabled={disabled}>추가</button>
      </div>
      {speakerError && <p className="over-limit" role="alert">{speakerError}</p>}
      {ordered.length > 0 && <ul className="speaker-list" aria-label="등록 화자">
        {ordered.map(speaker => <li key={speaker.id}>
          <span>{speaker.name}</span>
          <button type="button" aria-label={`${speaker.name} 화자 고정`} aria-pressed={speaker.pinned} disabled={disabled}
            onClick={() => onChange(blocks, speakers.map(item => item.id === speaker.id ? { ...item, pinned: !item.pinned } : item))}>
            {speaker.pinned ? '고정됨' : '고정'}
          </button>
        </li>)}
      </ul>}
    </form>
    <p className="editor-shortcuts" id="draft-shortcuts">
      <kbd>Enter</kbd> 새 블록 · <kbd>Shift+Enter</kbd> 줄바꿈 · <kbd>Esc</kbd> 편집기 나가기
      <br />
      빈 블록에서 <kbd>Tab</kbd> / <kbd>Shift+Tab</kbd> {ordered.length ? '화자 전환' : '첫 등장인물 추가'}
    </p>
    <div className="draft-blocks" role="group" aria-labelledby="draft-body-label">
      {blocks.map((block, index) => {
        const speaker = speakers.find(item => item.id === block.speakerId);
        return <div className={speaker ? 'draft-block is-dialogue' : 'draft-block'} key={block.id}>
          {speaker && <span className="avatar draft-speaker-avatar" aria-hidden="true">{Array.from(speaker.name)[0]}</span>}
          <select className="draft-block-label" aria-label={`${index + 1}번 블록 유형 또는 화자`} value={speaker?.id ?? ''}
            disabled={disabled} onChange={event => changeSpeaker(block, event.target.value || null)}>
            <option value="">본문</option>
            {ordered.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <textarea id={`draft-block-${block.id}`} className="draft-block-input" rows={2}
            aria-label={speaker ? `${speaker.name} 대사 ${index + 1}` : `본문 ${index + 1}`}
            aria-describedby="draft-shortcuts draft-status draft-limit" disabled={disabled} value={block.text}
            placeholder={speaker ? '대사를 써 보세요.' : '본문을 써 보세요.'}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            onBlur={() => { composing.current = false; }}
            onKeyDown={event => handleKey(event, block, index)}
            onChange={event => {
              const text = event.target.value;
              onChange(blocks.map(item => item.id === block.id ? { ...item, text } : item),
                text.trim() ? updateRecentSpeaker(speakers, block.speakerId) : speakers);
            }} />
        </div>;
      })}
    </div>
  </>;
}
