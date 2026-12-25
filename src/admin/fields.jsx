// Từng loại ô nhập. Mỗi ô nhận: id, path, node (mô tả trong schema.js), value, changed (khác bản đang
// dùng), problem ({ vi, en, any } là câu báo lỗi), actions, photos, locked.
import { ImagePlus, Images } from 'lucide-react';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isTranslated } from '../content/model.js';
import { ACCEPT } from './imageFile.js';
import PositionField from './PositionField.jsx';
import { cls, Segmented, Shell } from './ui.jsx';

export const fieldId = (path) => `o-${path.replace(/\./g, '-')}`;

const LANGS = { vi: 'tiếng Việt', en: 'tiếng Anh' };
const GROWS = CSS.supports('field-sizing', 'content');

const tidy = (text, keepEnd) => {
  const clean = text.normalize('NFC');
  return keepEnd ? clean.trimStart() : clean.trim();
};

// Dán từ Word, trang web, PDF: bỏ xuống dòng, dấu cách lạ, dấu tiếng Việt tách rời.
function pasteClean(event) {
  const text = event.clipboardData.getData('text/plain');
  const clean = text.normalize('NFC').replace(/[\s\u00a0]+/g, ' ');
  if (clean === text) return;
  event.preventDefault();
  document.execCommand('insertText', false, clean); // giữ được Ctrl+Z
}

// lang: có thì hiện nhãn VI, EN ở đầu ô.
function TextBox({ id, label, lang, max, value, keepEnd, placeholder, problem, onChange }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (GROWS) return;
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight + 2}px`;
  }, [value]);
  const count = [...value].length;

  return (
    <div className={cls('adm-box', lang && `is-${lang}`, count > max * 0.85 && 'is-near', problem && 'is-wrong')} style={{ '--used': Math.min(1, count / max) }}>
      {lang && (
        <span className="adm-box__lang" aria-hidden="true">
          {lang.toUpperCase()}
        </span>
      )}
      <textarea
        ref={ref}
        id={id}
        rows={1}
        lang={lang || 'vi'}
        spellCheck={lang === 'en'}
        aria-label={label}
        aria-invalid={Boolean(problem)}
        aria-describedby={problem ? `${id}-loi` : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, ' '))}
        onKeyDown={(event) => event.key === 'Enter' && !event.nativeEvent.isComposing && event.preventDefault()}
        onPaste={pasteClean}
        onBlur={(event) => {
          const clean = tidy(event.target.value, keepEnd);
          if (clean !== value) onChange(clean);
        }}
      />
      <span className="adm-box__count" aria-hidden="true">
        {count}/{max}
      </span>
      {problem && (
        <p className="adm-box__problem" id={`${id}-loi`}>
          {problem}
        </p>
      )}
    </div>
  );
}

function TextField({ id, path, node, value, changed, problem, actions }) {
  const both = isTranslated(node);
  const isLines = node.kind === 'lines';
  const blank = isLines ? Array(node.count).fill('') : '';
  const leaf = both ? { vi: value?.vi ?? blank, en: value?.en ?? blank, stale: value?.stale } : { vi: value ?? '' };
  const change = (lang, next) => (both ? actions.edit(path, lang, next) : actions.set(path, next));

  const boxes = (lang, max) => {
    const common = { lang: both ? lang : '', max, keepEnd: node.keepEnd, problem: problem?.[lang], placeholder: both && lang === 'en' ? 'Chưa dịch: trang hiện tiếng Việt' : '' };
    const label = both ? `${node.label}, ${LANGS[lang]}` : node.label;
    if (!isLines) return <TextBox key={lang} {...common} id={`${id}-${lang}`} label={label} value={leaf[lang]} onChange={(text) => change(lang, text)} />;
    return (
      <div key={lang} className="adm-lines">
        {Array.from({ length: node.count }, (_, i) => (
          <TextBox
            key={i}
            {...common}
            id={i ? `${id}-${lang}-${i}` : `${id}-${lang}`}
            label={`${label}, dòng ${i + 1}`}
            problem={i === node.count - 1 ? common.problem : ''}
            value={leaf[lang][i] ?? ''}
            onChange={(text) => change(lang, Array.from({ length: node.count }, (_unused, j) => (j === i ? text : leaf[lang][j] ?? '')))}
          />
        ))}
      </div>
    );
  };

  return (
    <Shell
      id={id}
      node={node}
      changed={changed}
      onRevert={() => actions.revert(path)}
      note={
        leaf.stale && (
          <p className="adm-stale">
            Tiếng Việt đã đổi, xem lại bản Anh có còn khớp không.
            <button type="button" className="adm-link" onClick={() => actions.reviewed(path)}>
              Vẫn khớp
            </button>
          </p>
        )
      }
    >
      <div className={cls(both && 'adm-pair')}>
        {boxes('vi', node.max[0])}
        {both && boxes('en', node.max[1])}
      </div>
    </Shell>
  );
}

function LinkField({ id, path, node, value, changed, problem, actions }) {
  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)}>
      <div className={cls('adm-box', problem && 'is-wrong')}>
        <input
          type="url"
          inputMode="url"
          id={`${id}-vi`}
          aria-label={node.label}
          aria-invalid={Boolean(problem)}
          value={value ?? ''}
          placeholder="https://"
          onChange={(event) => actions.set(path, event.target.value.trim())}
        />
        {problem && <p className="adm-box__problem">{problem.any}</p>}
      </div>
      {/^https:\/\//.test(value) && (
        <a className="adm-link" href={value} target="_blank" rel="noreferrer">
          Mở thử liên kết này
        </a>
      )}
    </Shell>
  );
}

function ChoiceField({ id, path, node, value, changed, problem, actions }) {
  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)} half={node.options.length > 4}>
      {node.options.length > 4 ? (
        <select id={`${id}-vi`} aria-label={node.label} value={value ?? ''} onChange={(event) => actions.set(path, event.target.value)}>
          {node.options.map(([option, name]) => (
            <option key={option} value={option}>
              {name}
            </option>
          ))}
        </select>
      ) : (
        <Segmented label={node.label} value={value} onChange={(option) => actions.set(path, option)} options={node.options} />
      )}
      {problem && <p className="adm-box__problem">{problem.any}</p>}
    </Shell>
  );
}

function NumberField({ id, path, node, value, changed, problem, actions }) {
  const [text, setText] = useState(String(value ?? ''));
  useEffect(() => {
    setText((now) => (Number(now) === value && now !== '' ? now : String(value ?? '')));
  }, [value]);
  if (node.ends) {
    return (
      <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)}>
        <div className="adm-slider">
          <span aria-hidden="true">{node.ends[0]}</span>
          <input type="range" id={`${id}-vi`} aria-label={node.label} min={node.min} max={node.max} step={node.step} value={value} onChange={(event) => actions.set(path, Number(event.target.value))} />
          <span aria-hidden="true">{node.ends[1]}</span>
        </div>
      </Shell>
    );
  }
  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)} half>
      <div className={cls('adm-box', problem && 'is-wrong')}>
        <input
          type="number"
          id={`${id}-vi`}
          aria-label={node.label}
          aria-invalid={Boolean(problem)}
          min={node.min}
          max={node.max}
          step={node.step}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            actions.set(path, event.target.value === '' ? null : Number(event.target.value));
          }}
        />
        {problem && <p className="adm-box__problem">{problem.any}</p>}
      </div>
    </Shell>
  );
}

function ImageField({ id, path, node, value, changed, problem, actions, photos }) {
  const inputRef = useRef(null);
  const [state, setState] = useState({}); // { busy, note, wrong }
  const [over, setOver] = useState(false);
  const src = photos.get(value)?.url || value;

  const take = async (file) => {
    if (!file) return;
    setState({ busy: true });
    try {
      const { small, width } = await actions.addImage(path, node, file);
      setState({ note: small ? `Ảnh gốc chỉ rộng ${width}px nên lên trang có thể bị mờ. Có bản lớn hơn thì nên thay.` : '' });
    } catch (error) {
      setState({ wrong: error.message });
    }
  };

  const shape = { '1:1': 'is-round', '16:9': 'is-wide' }[node.ratio] || (node.ratio ? '' : 'is-logo');
  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)}>
      <div
        className={cls('adm-image', shape, over && 'is-over', (problem || state.wrong) && 'is-wrong')}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          take(event.dataTransfer.files[0]);
        }}
      >
        <div className="adm-image__view">
          {src ? <img key={src} src={src} alt="" loading="lazy" onError={(event) => event.currentTarget.classList.add('is-lost')} /> : <span>Chưa có ảnh</span>}
          {over && <span className="adm-image__drop">Thả ảnh vào đây</span>}
        </div>
        <div className="adm-image__side">
          <div className="adm-image__buttons">
            <button type="button" id={`${id}-vi`} className="adm-btn" disabled={state.busy} onClick={() => inputRef.current.click()}>
              <ImagePlus size={16} aria-hidden /> {state.busy ? 'Đang xử lý' : 'Tải ảnh lên'}
            </button>
            <button type="button" className="adm-btn adm-btn--quiet" onClick={() => actions.browse(path, node)}>
              <Images size={16} aria-hidden /> Chọn ảnh có sẵn
            </button>
          </div>
          <p className="adm-field__hint">
            {node.ratio === '1:1' ? 'Nên dùng ảnh vuông' : node.ratio ? `Nên dùng ảnh ngang, tỉ lệ khoảng ${node.ratio}` : 'Kéo thả ảnh vào đây cũng được'}
            {node.ratio && `, rộng từ ${node.size}px. Kéo thả ảnh vào đây cũng được.`}
          </p>
          {state.note && <p className="adm-stale">{state.note}</p>}
          {(state.wrong || problem) && <p className="adm-box__problem">{state.wrong || problem.any}</p>}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          hidden
          onChange={(event) => {
            take(event.target.files[0]);
            event.target.value = '';
          }}
        />
      </div>
    </Shell>
  );
}

const KINDS = { text: TextField, lines: TextField, link: LinkField, choice: ChoiceField, number: NumberField, image: ImageField };

export const Field = memo(function Field(props) {
  const Kind = props.node.widget === 'position' ? PositionField : KINDS[props.node.kind];
  return <Kind {...props} />;
});
