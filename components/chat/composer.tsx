import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { LockKeyholeIcon, ChevronDownIcon, CheckIcon } from "lucide-react";
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./ui/select";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./ui/popover";
import { PromptInput, PromptInputAction, PromptInputActions, PromptInputTextarea } from "./prompt-input";

type Voice = { id: string; name: string; initials: string; region: string; regionShort: string; regionLabel: string; demo?: boolean };
type Tier = { id: string; label: string; rate: number; desc: string; caps: { emotion: boolean } };
type Emotion = { id: string; label: string };
type ComposerView = { text: string; voice: string; tier: string; emotion: string; chat: boolean; playing: boolean };
type ComposerConfig = {
  initial: ComposerView;
  maxCharacters: number;
  voices: Voice[];
  tiers: Tier[];
  emotions: Emotion[];
  onSelectVoice: (voice: string) => void;
  onSelectEmotion: (emotion: string) => void;
  onSelectTier: (tier: string) => void;
  onSubmit: (text: string) => void;
};
type ComposerStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => ComposerView;
  update: (changes: Partial<ComposerView>) => void;
  findTextarea: () => HTMLTextAreaElement | null;
};

function formatVoice(voice: Voice) {
  return voice.name + " · " + voice.regionShort;
}

function VoiceSelect({ selected, voices, onChange }: { selected: Voice; voices: Voice[]; onChange: (value: string) => void }) {
  const voiceLabel = `${selected.name}, ${selected.regionLabel}`;
  return (
    <Select value={selected.id} onValueChange={onChange}>
      <SelectTrigger className="chip chat-voice-trigger" data-act="voice" aria-label={`Giọng: ${voiceLabel}`} title={voiceLabel}>
        <span className="voice-avatar" data-region={selected.region} aria-hidden="true">
          <span className="avatar">{selected.initials}</span>
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="chat-select-menu" aria-label="Giọng nghe thử">
        {voices.map((voice) => (
          <SelectItem key={voice.id} value={voice.id} textValue={formatVoice(voice)}>
            <span className="chat-option-copy">
              <span>{voice.name}</span>
              <small>{voice.regionLabel}</small>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TierSelect({ selected, tiers, onChange }: { selected: Tier; tiers: Tier[]; onChange: (value: string) => void }) {
  return (
    <Select value={selected.id} onValueChange={onChange}>
      <SelectTrigger className="tier-select chat-tier-trigger" data-act="tier" aria-label={`Tier: ${selected.label}, ${selected.rate} credit mỗi ký tự`}>
        <span>{selected.label}</span>
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="chat-select-menu" aria-label="Tier chất lượng">
        {tiers.map((tier) => (
          <SelectItem key={tier.id} value={tier.id} textValue={tier.label}>
            <span className="chat-option-copy">
              <span>{tier.label}</span>
              <small>{tier.rate} credit / ký tự · {tier.desc}</small>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EmotionPopover({
  selected, emotions, locked, onChange,
}: { selected: Emotion; emotions: Emotion[]; locked: boolean; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" className={`chip chat-emotion-trigger${locked ? " is-locked" : selected.id === "default" ? "" : " is-active"}`}
          data-act="emotion" aria-label={`Cảm xúc: ${selected.label}${locked ? " (khóa ở tier Fast)" : ""}`}>
          <span>{!locked && selected.id !== "default" ? selected.label : "Cảm xúc"}</span>
          {locked ? <LockKeyholeIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="chat-emotion-menu" aria-label="Chọn cảm xúc">
        <PopoverTitle>Cảm xúc</PopoverTitle>
        <div className="vm:mt-2 vm:grid vm:gap-1" role="group" aria-label="Các lựa chọn cảm xúc">
          {emotions.map((emotion) => {
            const unavailable = locked && emotion.id !== "default";
            const active = selected.id === emotion.id;
            return (
              <Button key={emotion.id} type="button" variant="ghost" className="chat-emotion-option"
                aria-pressed={active} disabled={unavailable} onClick={() => { onChange(emotion.id); setOpen(false); }}>
                {emotion.label}
                {unavailable ? <small>Standard+</small> : active ? <CheckIcon aria-hidden /> : null}
              </Button>
            );
          })}
        </div>
        {locked && <p className="chat-lock-note">Tier Fast chỉ hỗ trợ giọng mặc định. Chọn Standard để mở cảm xúc.</p>}
      </PopoverContent>
    </Popover>
  );
}

// Adaptation of Prompt Kit's Prompt Input with Actions. The existing
// prototype supplies audio, voice data, tier rules and conversation history.
function PromptInputWithActions({ config, store }: { config: ComposerConfig; store: ComposerStore }) {
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [focused, setFocused] = useState(false);
  const voice = config.voices.find((item) => item.id === view.voice) ?? config.voices[0];
  const tier = config.tiers.find((item) => item.id === view.tier) ?? config.tiers[0];
  const emotion = config.emotions.find((item) => item.id === view.emotion) ?? config.emotions[0];
  const count = Array.from(view.text).length;
  const tooLong = count > config.maxCharacters;
  const sendLabel = view.playing ? "Dừng phát" : "Nghe thử";

  function insertPause() {
    const input = store.findTextarea();
    if (!input) return;
    const before = view.text.slice(0, input.selectionStart);
    const after = view.text.slice(input.selectionEnd);
    const inserted = `${before && !/\s$/.test(before) ? " " : ""}[pause=500ms]${after && !/^\s/.test(after) ? " " : ""}`;
    store.update({ text: before + inserted + after });
    requestAnimationFrame(() => {
      if (!input.isConnected) return;
      const cursor = before.length + inserted.length;
      input.focus();
      input.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <form className="vm:w-full" onSubmit={(event) => { event.preventDefault(); config.onSubmit(view.text); }}>
      <PromptInput id="composer" value={view.text} onValueChange={(text) => store.update({ text })}
        onSubmit={() => config.onSubmit(view.text)} isLoading={view.playing} maxHeight="min(40dvh, 196px)"
        className={`composer glass a-panel${tooLong ? " is-over" : ""}`}>
        <label className="sr-only" htmlFor="composer-text">Văn bản cần đọc</label>
        <PromptInputTextarea id="composer-text" className="composer-text scroll a-pop1"
          maxLength={config.maxCharacters * 2} aria-describedby="composer-count" aria-invalid={tooLong || undefined}
          placeholder={view.chat ? "Nhập câu tiếp theo…" : "Gõ một câu tiếng Việt hoặc tiếng Anh…"}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
        <div className="composer-count-row">
          <span id="composer-count" aria-live="polite"
            className={`counter${focused || count > config.maxCharacters * 0.8 ? " show" : ""}${tooLong ? " over" : ""}`}>
            {count} / {config.maxCharacters}
          </span>
        </div>
        <PromptInputActions className="composer-tools">
          <div className="composer-chips a-pop2">
            <VoiceSelect selected={voice} voices={config.voices.filter((item) => item.demo || item.id === voice.id)} onChange={config.onSelectVoice} />
            <EmotionPopover selected={emotion} emotions={config.emotions} locked={!tier.caps.emotion} onChange={config.onSelectEmotion} />
            <PromptInputAction tooltip="Chèn ngắt 0,5 giây" className="chat-tooltip">
              <Button type="button" variant="ghost" className="chip" data-act="pause" onClick={insertPause}>Chèn ngắt</Button>
            </PromptInputAction>
          </div>
          <div className="composer-right a-pop3">
            <TierSelect selected={tier} tiers={config.tiers} onChange={config.onSelectTier} />
            <Button asChild variant="ghost" className="chip composer-transcribe">
              <a href="#/app/stt">Chép lời tệp</a>
            </Button>
            <PromptInputAction tooltip={sendLabel} className="chat-tooltip">
              <Button id="send" type="submit" className="send send-text a-send" aria-label={sendLabel} disabled={tooLong && !view.playing}>
                <span className="send-label">{view.playing ? "Dừng" : "Nghe thử"}</span>
              </Button>
            </PromptInputAction>
          </div>
        </PromptInputActions>
      </PromptInput>
    </form>
  );
}

function mount(host: HTMLElement, config: ComposerConfig) {
  let snapshot = config.initial;
  const listeners = new Set<() => void>();
  const store: ComposerStore = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    update: (changes) => {
      snapshot = { ...snapshot, ...changes };
      listeners.forEach((listener) => listener());
    },
    findTextarea: () => host.querySelector("textarea"),
  };
  const root = createRoot(host);
  root.render(<PromptInputWithActions config={config} store={store} />);
  return {
    update: store.update,
    focus: () => store.findTextarea()?.focus(),
    replaceText: (text: string) => {
      store.update({ text });
      requestAnimationFrame(() => {
        const input = store.findTextarea();
        input?.focus();
        input?.setSelectionRange(text.length, text.length);
      });
    },
    unmount: () => root.unmount(),
  };
}

declare global {
  interface Window {
    VM: { chatComposer: { mount: typeof mount } };
  }
}
window.VM.chatComposer = { mount };
