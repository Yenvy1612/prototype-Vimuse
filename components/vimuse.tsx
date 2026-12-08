import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Adapted from ViMuse 3d1b96f: shared/brand.tsx, shared/studio-ui.tsx
// and app/(marketing)/page.tsx. Keep the ribbon brand used by this prototype.
const glyphs = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  wave: <path d="M4 10v4m4-8v12m4-15v18m4-15v12m4-8v4" />,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8" /></>,
  voices: <><circle cx="9" cy="8" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a4 4 0 0 1 0 8m2 3a6 6 0 0 1 2 5" /></>,
  jobs: <><rect x="4" y="5" width="16" height="16" rx="3" /><path d="M8 3v4m8-4v4M8 12h8m-8 4h5" /></>,
  code: <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" />,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="3" /><path d="M3 9h18m-5 5h5" /></>,
  users: <><circle cx="9" cy="7" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-17a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2" /></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
};
type IconName = keyof typeof glyphs;

function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`ic ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {glyphs[name]}
    </svg>
  );
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 44 36" fill="none" strokeLinecap="round" aria-hidden="true">
      <path className="m1" d="M3 17v5M9 12v14" stroke="#9e5bff" strokeWidth="4" />
      <path className="m2" d="M16 28c2-6 3-20 7-20s5 22 9 20 3-13 5-14" stroke="#7b3dff" strokeWidth="7" />
      <path className="m3" d="M23 8c4 0 5 22 9 20s3-13 5-14" stroke="#2563ff" strokeWidth="7" />
      <path className="m4" d="M32 28c3-2 3-13 5-14M41 17v6" stroke="#00cce8" strokeWidth="4" />
    </svg>
  );
}

function Brand({ href, className }: { href: string; className: string }) {
  return (
    <a href={href} className={`brand ${className}`} aria-label="ViMuse — Trang chủ">
      <BrandMark />
      <span className="brand-word">ViMuse<span className="brand-dot">.</span></span>
    </a>
  );
}

// SectionHeading and AuthHeading follow the headings in ViMuse 7b7ef45.
function SectionHeading({ id, title, children }: { id?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return <header><h2 className="pane-title" id={id}>{title}</h2>{children && <p className="pane-lead">{children}</p>}</header>;
}

function AuthHeading({ title, children }: { title: string; children: React.ReactNode }) {
  return <header><h1>{title}</h1><p className="lead">{children}</p></header>;
}

// ViMuse PasswordInput's input/toggle structure, with the demo's own PNGs and validation.
function PasswordInput({ registration = false }: { registration?: boolean }) {
  return (
    <span className="password-control" data-slot="input-group">
      <input className="input" data-slot="input-group-control" id="auth-password" type="password" name="password" autoComplete={registration ? "new-password" : "current-password"} required minLength={8} placeholder={registration ? "Tối thiểu 8 ký tự" : undefined} />
      <button className="password-toggle" data-slot="button" type="button" data-password-toggle="" aria-label="Hiện mật khẩu" aria-controls="auth-password">
        <img className="password-toggle-icon" src="assets/icons/hide.png" alt="" loading="lazy" />
      </button>
    </span>
  );
}

function PageTitle({ title, className }: { title: string; className: string }) {
  return <h1 className={className}>{title}</h1>;
}

function PageHeading({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <header className="page-head">
      <div><PageTitle title={title} className="page-title" />{description && <p className="page-sub">{description}</p>}</div>
      {action}
    </header>
  );
}

function StatusBadge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`status ${tone}`}>{children}</span>;
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="empty"><b>{title}</b>{description}</div>;
}

// Native HTML versions of the ViMuse 7b7ef45 shared/ui primitives.
// Prototype CSS supplies variants, while its existing event handlers supply behavior.
type Props = { className: string; children?: React.ReactNode };
function Button({ className, children }: Props) {
  return <button data-slot="button" data-variant="%%VARIANT%%" className={className} data-template-attrs="">{children}</button>;
}
function Input({ className }: Props) {
  return <input data-slot="input" className={className} data-template-attrs="" />;
}
function Textarea({ className, defaultValue }: { className: string; defaultValue: string }) {
  return <textarea data-slot="textarea" className={className} data-template-attrs="" defaultValue={defaultValue} />;
}
function Badge({ className, children }: Props) {
  return <span data-slot="badge" className={className}>{children}</span>;
}
function Table({ label, columns, rows }: { label: string; columns: React.ReactNode; rows: React.ReactNode }) {
  return (
    <div className="table-scroll" data-slot="table-container">
      <table className="dt" data-slot="table" aria-label={label}>
        <thead data-slot="table-header"><tr data-slot="table-row">{columns}</tr></thead>
        <tbody data-slot="table-body">{rows}</tbody>
      </table>
    </div>
  );
}
function DialogContent({ className, children }: Props) {
  return (
    <>
      <div className="modal-backdrop" data-slot="dialog-overlay" />
      <div className={`modal glass ${className}`} data-slot="dialog-content" role="dialog" aria-modal="true" aria-labelledby="%%TITLEID%%">
        %%CLOSE%%
        <h2 className="modal-title" data-slot="dialog-title" id="%%TITLEID%%">%%TITLE%%</h2>
        {children}
      </div>
    </>
  );
}

// Layouts from the ribbon-era VoiceCard, TtsOutputPlayer and CreditBucketCards
// (ViMuse 3d1b96f), with prototype canvas and action slots.
function VoiceCard({ showcase = false }: { showcase?: boolean }) {
  const name = <h3 className="vcard-name">%%NAME%%</h3>;
  const region = <div className="vcard-region">%%REGION%%</div>;
  return (
    <article className={showcase ? "vcard vcard-showcase" : "vcard"} data-slot="voice-card" data-vcard="%%ID%%">
      <div className="vcard-top">
        {showcase ? (
          <>
            <div className="voice-avatar" data-region="%%REGIONKEY%%">%%AVATAR%%</div>
            <div className="voice-identity">
              <div className="voice-name-row">{name}%%BADGE%%</div>
              {region}
            </div>
          </>
        ) : <><div>{name}{region}</div>%%BADGE%%</>}
      </div>
      <div className="vtags">%%TAGS%%</div>
      <p className="vquote">“%%QUOTE%%”</p>
      <div className="vcard-actions">
        %%PLAY%%
        <canvas data-vrib="%%ID%%" aria-hidden="true" />
        {!showcase && "%%USE%%"}
      </div>
      {showcase && "%%USE%%"}
    </article>
  );
}
function TtsOutputPlayer() {
  return <div className="rplayer" data-slot="tts-output-player">%%BUTTON%%%%WAVEFORM%%%%TIME%%</div>;
}
function CreditBucketCard() {
  return (
    <article className="bucket" data-slot="credit-bucket">
      <small>%%LABEL%%</small><b>%%VALUE%%</b>
      <div className="bar"><i style={{ width: "%%WIDTH%%%" }} /></div>
      <div className="foot"><span>%%NOTE%%</span><span>%%DATE%%</span></div>
    </article>
  );
}

function PlatformSection() {
  const features = [
    { name: "wave", title: <>Viết một lần.<br />Kể theo cách riêng.</>, description: "Chọn giọng đọc, điều chỉnh tốc độ và xem credit ước tính trước khi tạo âm thanh.", href: "#/app/tts", label: "Tạo giọng nói" },
    { name: "mic", title: <>Giữ lại từng lời<br />quan trọng.</>, description: "Đưa tệp âm thanh vào Studio để nhận bản chép lời và theo dõi tiến trình xử lý.", href: "#/app/stt", label: "Chép lời âm thanh" },
    { name: "code", title: <>Đưa giọng nói<br />vào sản phẩm.</>, description: "Quản lý API key theo workspace, dùng chung credit và theo dõi tác vụ của bạn.", href: "#/app/api-keys", label: "Quản lý API key" },
  ] as const;
  return (
    <section className="landing-platform" aria-labelledby="platform-title">
      <SectionHeading id="platform-title" title={<>Từ câu chữ đến âm thanh.<br />Và ngược lại.</>}>
        Mọi công cụ cần thiết, trong cùng một workspace. Bắt đầu từ điều bạn muốn tạo ra.
      </SectionHeading>
      <div className="platform-grid">
        {features.map((feature) => (
          <article key={feature.name} className="platform-feature">
            <Icon name={feature.name} className={`platform-icon platform-icon-${feature.name}`} />
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
            <a className="link" href={feature.href}>{feature.label}<Icon name="arrow" /></a>
          </article>
        ))}
      </div>
    </section>
  );
}

// Export HTML so the demo can render these React components without a browser bundle.
export const templates = {
  brand: renderToStaticMarkup(<Brand href="%%HREF%%" className="%%CLASS%%" />),
  brandMark: renderToStaticMarkup(<BrandMark />),
  icons: Object.fromEntries(Object.keys(glyphs).map((name) => [name, renderToStaticMarkup(<Icon name={name as IconName} className="%%CLASS%%" />)])),
  sectionHeading: renderToStaticMarkup(<SectionHeading title="%%TITLE%%">%%DESCRIPTION%%</SectionHeading>),
  voicesHeading: renderToStaticMarkup(<SectionHeading id="voices-title" title={<>Kho giọng nói tuyển chọn 3 miền.<br />Đầy đủ sắc thái cảm xúc.</>}>Tối ưu cho tin tức, đọc truyện, thuyết minh phim, quảng cáo TVC và e-learning.</SectionHeading>),
  pricingHeading: renderToStaticMarkup(<SectionHeading id="pricing-title" title="Chọn cách bạn muốn kể.">Ba cấp dịch vụ, cùng một đơn vị credit.<br />Ước tính credit hiển thị trước mỗi tác vụ tạo giọng trong Studio.</SectionHeading>),
  authHeading: renderToStaticMarkup(<AuthHeading title="%%TITLE%%">%%DESCRIPTION%%</AuthHeading>),
  verifyHeading: renderToStaticMarkup(<AuthHeading title="Xác minh email">Nhập mã 6 số đã gửi tới email của bạn.<br /><small>(Prototype: nhập 6 số bất kỳ)</small></AuthHeading>),
  loginPassword: renderToStaticMarkup(<PasswordInput />),
  registerPassword: renderToStaticMarkup(<PasswordInput registration />),
  pageTitle: renderToStaticMarkup(<PageTitle title="%%TITLE%%" className="%%CLASS%%" />),
  pageHeading: renderToStaticMarkup(<PageHeading title="%%TITLE%%" description="%%DESCRIPTION%%" action="%%ACTION%%" />),
  statusBadge: renderToStaticMarkup(<StatusBadge tone="%%TONE%%">%%LABEL%%</StatusBadge>),
  emptyState: renderToStaticMarkup(<EmptyState title="%%TITLE%%" description="%%DESCRIPTION%%" />),
  button: renderToStaticMarkup(<Button className="%%CLASS%%">%%CONTENT%%</Button>),
  input: renderToStaticMarkup(<Input className="%%CLASS%%" />),
  textarea: renderToStaticMarkup(<Textarea className="%%CLASS%%" defaultValue="%%CONTENT%%" />),
  badge: renderToStaticMarkup(<Badge className="%%CLASS%%">%%LABEL%%</Badge>),
  table: renderToStaticMarkup(<Table label="%%LABEL%%" columns="%%COLUMNS%%" rows="%%ROWS%%" />),
  dialog: renderToStaticMarkup(<DialogContent className="%%CLASS%%">%%BODY%%</DialogContent>),
  voiceCard: renderToStaticMarkup(<VoiceCard />),
  showcaseVoiceCard: renderToStaticMarkup(<VoiceCard showcase />),
  ttsOutputPlayer: renderToStaticMarkup(<TtsOutputPlayer />),
  creditBucket: renderToStaticMarkup(<CreditBucketCard />),
  platform: renderToStaticMarkup(<PlatformSection />),
};
