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

function TextBox({ id, label, lang, showLangTag, max, value, keepEnd, placeholder, problem, onChange }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (GROWS) return;
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight + 2}px`;
  }, [value]);
  const count = [...value].length;
  const over = count > max;

  return (
    <div className={cls('adm-box', showLangTag && 'has-lang', (problem || over) && 'is-wrong')}>
      <textarea
        ref={ref}
        id={id}
        rows={1}
        lang={lang || 'vi'}
        spellCheck
        aria-label={label}
        aria-invalid={Boolean(problem || over)}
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
      {showLangTag && (
        <span className="adm-box__lang" aria-hidden="true">
          {lang.toUpperCase()}
        </span>
      )}
      <span
        className={cls('adm-box__count', over ? 'is-over' : count > max * 0.85 && 'is-near')}
        aria-hidden="true"
      >
        {over ? `Dư ${count - max} (${count}/${max})` : `${count}/${max}`}
      </span>
      {problem && (
        <p className="adm-box__problem" id={`${id}-loi`}>
          {problem}
        </p>
      )}
    </div>
  );
}

function TextField({ id, path, node, value, changed, problem, actions, editMode = 'vi' }) {
  const [enOpen, setEnOpen] = useState(false);
  const both = isTranslated(node);
  const mode = both ? (editMode === 'en' ? 'en' : 'vi') : 'vi';
  const isLines = node.kind === 'lines';
  const blank = isLines ? Array(node.count).fill('') : '';
  const leaf = both ? { vi: value?.vi ?? blank, en: value?.en ?? blank, stale: value?.stale } : { vi: value ?? '' };
  const change = (lang, next) => (both ? actions.edit(path, lang, next) : actions.set(path, next));
  const viReference = Array.isArray(leaf.vi) ? leaf.vi.filter(Boolean).join(' / ') : leaf.vi;
  const enReference = Array.isArray(leaf.en) ? leaf.en.filter(Boolean).join(' / ') : leaf.en;
  const isFallbackEn = both && Boolean(viReference) && !enReference;
  const showInlineEn = both && mode === 'vi' && (enOpen || Boolean(leaf.stale) || Boolean(problem?.en));
  const showInlineVi = both && mode === 'en' && Boolean(problem?.vi);

  useEffect(() => {
    if (mode !== 'vi') setEnOpen(false);
  }, [mode]);

  const boxCommon = (lang, max) => ({
    lang: both ? lang : 'vi',
    showLangTag: false,
    max,
    keepEnd: node.keepEnd,
    problem: problem?.[lang],
    placeholder: both && lang === 'en' ? 'Chưa dịch — trang sẽ tự hiện tạm bản Tiếng Việt' : '',
  });

  const lineBox = (lang, max, i) => {
    const common = boxCommon(lang, max);
    const label = both ? `${node.label}, ${LANGS[lang]}` : node.label;
    return (
      <TextBox
        key={`${lang}-${i}`}
        {...common}
        id={i ? `${id}-${lang}-${i}` : `${id}-${lang}`}
        label={`${label}, dòng ${i + 1}`}
        problem={i === node.count - 1 ? common.problem : ''}
        value={leaf[lang][i] ?? ''}
        onChange={(text) => change(lang, Array.from({ length: node.count }, (_unused, j) => (j === i ? text : leaf[lang][j] ?? '')))}
      />
    );
  };

  const boxes = (lang, max) => {
    const common = boxCommon(lang, max);
    const label = both ? `${node.label}, ${LANGS[lang]}` : node.label;
    if (!isLines) return <TextBox key={lang} {...common} id={`${id}-${lang}`} label={label} value={leaf[lang]} onChange={(text) => change(lang, text)} />;
    return <div key={lang} className="adm-lines">{Array.from({ length: node.count }, (_, i) => lineBox(lang, max, i))}</div>;
  };

  return (
    <Shell
      id={id}
      node={node}
      changed={changed}
      onRevert={() => actions.revert(path)}
      note={
        mode === 'en' &&
        (leaf.stale ? (
          <p className="adm-stale">
            Tiếng Việt vừa đổi — cần kiểm tra lại bản Tiếng Anh.
            <button type="button" className="adm-link" onClick={() => actions.reviewed(path)}>
              Bản Anh vẫn khớp
            </button>
          </p>
        ) : isFallbackEn ? (
          <p className="adm-fallback-note">Chưa có bản dịch — trang Tiếng Anh đang dùng tạm nội dung Tiếng Việt.</p>
        ) : null)
      }
    >
      {mode === 'en' ? (
        <div className="adm-single-en">
          {viReference && <p className="adm-vi-ref">Tiếng Việt: {viReference}</p>}
          {boxes('en', node.max[1])}
          {showInlineVi && (
            <div className="adm-inline-en">
              <div className="adm-inline-en__head">
                <span>Tiếng Việt cần sửa</span>
              </div>
              {boxes('vi', node.max[0])}
            </div>
          )}
        </div>
      ) : (
        <div className="adm-single-vi">
          {boxes('vi', node.max[0])}
          {showInlineEn ? (
            <div className="adm-inline-en">
              <div className="adm-inline-en__head">
                <span>{leaf.stale ? 'Cập nhật bản Tiếng Anh tương ứng' : 'Tiếng Anh'}</span>
                {leaf.stale ? (
                  <button
                    type="button"
                    className="adm-link"
                    onClick={() => {
                      actions.reviewed(path);
                      setEnOpen(false);
                    }}
                  >
                    Bản Anh vẫn khớp
                  </button>
                ) : (
                  !problem?.en && (
                    <button type="button" className="adm-link" onClick={() => setEnOpen(false)}>
                      Thu gọn
                    </button>
                  )
                )}
              </div>
              {boxes('en', node.max[1])}
            </div>
          ) : (
            both && (
              <button
                type="button"
                className={cls('adm-vi-ref adm-vi-ref--btn', isFallbackEn && 'is-fallback')}
                title="Bấm để sửa nhanh bản Tiếng Anh ngay tại đây"
                onClick={() => setEnOpen(true)}
              >
                <span>
                  Tiếng Anh: {enReference || <em>Đang dùng tạm Tiếng Việt</em>}
                </span>
                <span className="adm-vi-ref__act">Sửa</span>
              </button>
            )
          )}
        </div>
      )}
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

  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)}>
      <div
        className={cls('adm-image', over && 'is-over', (problem || state.wrong) && 'is-wrong')}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          take(event.dataTransfer.files[0]);
        }}
      >
        {over && (
          <div className="adm-image__drop" aria-hidden="true">
            <ImagePlus size={18} /> Thả ảnh vào đây để thay
          </div>
        )}
        <div
          className={cls(
            'adm-image__view',
            !node.ratio && 'is-logo',
            node.ratio === '1:1' && 'is-square',
            node.ratio === '16:9' && 'is-wide'
          )}
        >
          {src ? <img key={src} src={src} alt="" loading="lazy" onError={(event) => event.currentTarget.classList.add('is-lost')} /> : <span>Chưa có ảnh</span>}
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
