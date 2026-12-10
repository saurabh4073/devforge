import DiffResult from './components/DiffResult';
import { compareLines, compareJson, type DiffLine } from './diff';
import Formatter from './components/Formatter';
import { useEffect, useMemo, useState } from 'react';
import { Search, ArrowLeft, ArrowRight, Copy, Check, Star, Sun, Moon, Menu, X, RotateCcw, ArrowLeftRight, ExternalLink } from 'lucide-react';
import { tools, categories, Tool } from './tools';
const initial = (key: string, fallback: string) => {
    try {
        return localStorage.getItem(key) || fallback;
    }
    catch {
        return fallback;
    }
};
const zones = ['UTC', 'America/Phoenix', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Toronto', 'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney', 'Pacific/Auckland'];
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const pad = (n: number) => String(n).padStart(2, '0');
const localDateTime = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
function zonedParts(date: Date, zone: string) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(date);
    return Object.fromEntries(parts.map(p => [p.type, Number(p.value)])) as Record<string, number>;
}
function fromZone(value: string, zone: string) {
    const [date, time] = value.split('T');
    if (!date || !time)
        throw Error('Select a date and time');
    const [y, m, d] = date.split('-').map(Number);
    const [h, min] = time.split(':').map(Number);
    const target = Date.UTC(y, m - 1, d, h, min);
    let guess = target;
    for (let i = 0; i < 4; i++) {
        const p = zonedParts(new Date(guess), zone);
        const actual = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
        guess += target - actual;
    }
    const p = zonedParts(new Date(guess), zone);
    if (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) !== target)
        throw Error('This local time does not exist in the selected zone (DST transition).');
    return new Date(guess);
}
function fmt(date: Date, zone: string) {
    return new Intl.DateTimeFormat('en-US', {
        timeZone: zone, dateStyle: 'full', timeStyle: 'long'
    }).format(date);
}
function b64Encode(s: string) {
    return btoa(Array.from(new TextEncoder().encode(s), b => String.fromCharCode(b)).join(''));
}
function b64Decode(s: string) {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0)));
}
function csvParse(text: string) {
    const rows: string[][] = [];
    let row: string[] = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
            if (quoted && text[i + 1] === '"') {
                cell += '"';
                i++;
            }
            else
                quoted = !quoted;
        }
        else if (c === ',' && !quoted) {
            row.push(cell);
            cell = '';
        }
        else if ((c === '\n' || c === '\r') && !quoted) {
            if (c === '\r' && text[i + 1] === '\n')
                i++;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
        }
        else
            cell += c;
    }
    if (quoted)
        throw Error('Unclosed CSV quote');
    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }
    return rows;
}
function csvEscape(s: string) {
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const sample = '{"hello":"world","count":3,"active":true}';
function App() {
    const [selected, setSelected] = useState(location.hash.slice(1).replace('/tools/', ''));
    const [category, setCategory] = useState('All tools');
    const [query, setQuery] = useState('');
    const [favorites, setFavorites] = useState<string[]>(() => {
        try {
            return JSON.parse(initial('df-favs', '[]'));
        }
        catch {
            return [];
        }
    });
    const [dark, setDark] = useState(initial('df-theme', 'light') === 'dark');
    const [menu, setMenu] = useState(false);
    const [copied, setCopied] = useState(false);
    const [input, setInput] = useState('');
    const [secondary, setSecondary] = useState('');
    const [output, setOutput] = useState('');
    const [diffLines, setDiffLines] = useState<DiffLine[]>([]);
    const [error, setError] = useState('');
    const [mode, setMode] = useState('Format');
    const [from, setFrom] = useState(zones.includes(localZone) ? localZone : 'UTC');
    const [to, setTo] = useState('UTC');
    const [dateTime, setDateTime] = useState(localDateTime);
    const [color1, setColor1] = useState('#667eea');
    const [color2, setColor2] = useState('#a855f7');
    const [amount, setAmount] = useState(12);
    const [blur, setBlur] = useState(28);
    const [spread, setSpread] = useState(0);
    const [passLength, setPassLength] = useState(20);
    const [includeSymbols, setIncludeSymbols] = useState(true);
    const [regexFlags, setRegexFlags] = useState('g');
    useEffect(() => {
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        localStorage.setItem('df-theme', dark ? 'dark' : 'light');
    }, [dark]);
    useEffect(() => {
        localStorage.setItem('df-favs', JSON.stringify(favorites));
    }, [favorites]);
    useEffect(() => {
        const sync = () => setSelected(location.hash.startsWith('#/tools/') ? decodeURIComponent(location.hash.slice(8)) : '');
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, []);
    const active = tools.find(t => t.id === selected);
    const filtered = useMemo(() => tools.filter(t => (category === 'All tools' || (category === 'Favorites' ? favorites.includes(t.id) : t.category === category)) && (`${t.name} ${t.description} ${t.category}`.toLowerCase().includes(query.toLowerCase()))), [category, query, favorites]);
    function openTool(t: Tool) {
        location.hash = '/tools/' + t.id;
        setSelected(t.id);
        setInput(['json', 'jsonmin', 'jsondiff'].includes(t.id) ? sample : '');
        setSecondary('');
        setOutput('');
        setError('');
        setMode('Format');
        setMenu(false);
        window.scrollTo({
            top: 0, behavior: 'smooth'
        });
    }
    function goHome() {
        location.hash = '';
        setSelected('');
        setOutput('');
        setError('');
    }
    function toggleFav(id: string) {
        setFavorites(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
    }
    async function copy(s: string) {
        try {
            await navigator.clipboard.writeText(s);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        }
        catch {
            setError('Clipboard unavailable. Select and copy the result manually.');
        }
    }
    async function run(action = mode) {
        setError('');
        setOutput('');
        try {
            let result = '';
            switch (selected) {
                case 'json':
                case 'jsonmin': {
                    const parsed = JSON.parse(input);
                    result = selected === 'jsonmin' || action === 'Minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
                    break;
                }
                case 'jwt': {
                    const parts = input.trim().split('.');
                    if (parts.length !== 3)
                        throw Error('Expected a JWT with three dot-separated parts');
                    const decode = (v: string) => JSON.parse(b64Decode(v.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(v.length / 4) * 4, '=')));
                    result = JSON.stringify({
                        header: decode(parts[0]), payload: decode(parts[1])
                    }, null, 2) + '\n\nNote: Decoding does not verify the signature.';
                    break;
                }
                case 'base64':
                    result = action === 'Decode' ? b64Decode(input) : b64Encode(input);
                    break;
                case 'url':
                    result = action === 'Decode' ? decodeURIComponent(input) : encodeURIComponent(input);
                    break;
                case 'uuid':
                    result = Array.from({ length: Math.min(50, Math.max(1, Number(input) || 1)) }, () => crypto.randomUUID()).join('\n');
                    break;
                case 'timestamp': {
                    const n = Number(input.trim());
                    if (!input.trim() || !Number.isFinite(n))
                        throw Error('Enter a valid Unix timestamp');
                    const d = new Date(n * (Math.abs(n) < 1e11 ? 1000 : 1));
                    if (Number.isNaN(d.getTime()))
                        throw Error('Timestamp is out of range');
                    result = `UTC: ${d.toISOString()}\nLocal: ${d.toLocaleString()}\nSeconds: ${Math.floor(d.getTime() / 1000)}\nMilliseconds: ${d.getTime()}`;
                    break;
                }
                case 'timezone': {
                    const d = fromZone(dateTime, from);
                    result = `${fmt(d, to)}\n\nISO 8601: ${d.toISOString()}\nUnix seconds: ${Math.floor(d.getTime() / 1000)}\nUnix milliseconds: ${d.getTime()}\n\n${[from, to, ...zones.filter(z => !([from, to].includes(z))).slice(0, 4)].map(z => `${z}: ${fmt(d, z)}`).join('\n')}`;
                    break;
                }
                case 'regex': {
                    const re = new RegExp(input, regexFlags);
                    const matches = Array.from(secondary.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))).slice(0, 100);
                    result = matches.length ? matches.map((m, i) => `${i + 1}. "${m[0]}" at index ${m.index}`).join('\n') : 'No matches found';
                    break;
                }
                case 'diff': {
                    const lines = compareLines(input, secondary);
                    setDiffLines(lines);
                    result = lines.map(l => (l.kind === 'add' ? '+ ' : l.kind === 'remove' ? '- ' : '  ') + l.text).join('\n') || 'No changes';
                    break;
                }
                case 'hash': {
                    const data = new TextEncoder().encode(input);
                    const bytes = new Uint8Array(await crypto.subtle.digest(action === 'SHA-512' ? 'SHA-512' : 'SHA-256', data));
                    result = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
                    break;
                }
                case 'color': {
                    const hex = input.trim() || color1;
                    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
                    if (!m)
                        throw Error('Enter a 6-digit HEX color, e.g. #667eea');
                    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
                    const vals = [r, g, b].map(v => v / 255), max = Math.max(...vals), min = Math.min(...vals), delta = max - min;
                    let h = 0, s = 0;
                    const l = (max + min) / 2;
                    if (delta) {
                        s = delta / (1 - Math.abs(2 * l - 1));
                        switch (max) {
                            case vals[0]:
                                h = ((vals[1] - vals[2]) / delta) % 6;
                                break;
                            case vals[1]:
                                h = (vals[2] - vals[0]) / delta + 2;
                                break;
                            default: h = (vals[0] - vals[1]) / delta + 4;
                        }
                        h = (h * 60 + 360) % 360;
                    }
                    result = `HEX: #${m[1].toUpperCase()}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
                    break;
                }
                case 'csv': {
                    if (action === 'JSON → CSV') {
                        const arr = JSON.parse(input);
                        if (!Array.isArray(arr))
                            throw Error('Provide an array of JSON objects');
                        const keys = Array.from(new Set(arr.flatMap(o => Object.keys(o))));
                        result = [keys.map(csvEscape).join(','), ...arr.map(o => keys.map(k => csvEscape(o[k] === undefined ? '' : typeof o[k] === 'object' ? JSON.stringify(o[k]) : String(o[k]))).join(','))].join('\n');
                    }
                    else {
                        const rows = csvParse(input);
                        const keys = rows.shift() || [];
                        result = JSON.stringify(rows.filter(r => r.some(v => v)).map(r => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? '']))), null, 2);
                    }
                    break;
                }
                case 'password': {
                    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' + (includeSymbols ? '!@#$%^&*_-+=?' : '');
                    const bytes = new Uint32Array(Math.min(256, Math.max(4, passLength)));
                    crypto.getRandomValues(bytes);
                    result = Array.from(bytes, n => chars[n % chars.length]).join('');
                    break;
                }
                case 'gradient':
                    result = `background: linear-gradient(135deg, ${color1}, ${color2});`;
                    break;
                case 'shadow':
                    result = `box-shadow: 0 ${amount}px ${blur}px ${spread}px rgba(15, 23, 42, 0.18);`;
                    break;
                case 'sql':
                    result = input.replace(/\s+/g, ' ').replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|LEFT JOIN|RIGHT JOIN|INNER JOIN|JOIN|UNION|ON)\b/gi, '\n$1').replace(/,\s*/g, ',\n  ').trim();
                    break;
                case 'case':
                    result = action === 'UPPERCASE' ? input.toUpperCase() : action === 'lowercase' ? input.toLowerCase() : input.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
                    break;
                case 'lorem': {
                    const sentence = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae sapien at libero tincidunt facilisis. Donec tempus, nunc non gravida cursus, lorem erat porttitor sapien, vel pulvinar lectus nulla sed lorem.';
                    result = Array.from({ length: Math.min(20, Math.max(1, Number(input) || 3)) }, () => sentence).join('\n\n');
                    break;
                }
                case 'jsondiff': {
                    const lines = compareJson(input, secondary);
                    setDiffLines(lines);
                    result = lines.map(l => (l.kind === 'add' ? '+ ' : l.kind === 'remove' ? '- ' : '  ') + l.text).join('\n') || 'No changes';
                    break;
                }
            }
            setOutput(result);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Unable to process input');
        }
    }
    const modes: Record<string, string[]> = {
        json: ['Format', 'Minify'], base64: ['Encode', 'Decode'], url: ['Encode', 'Decode'], hash: ['SHA-256', 'SHA-512'], csv: ['CSV → JSON', 'JSON → CSV'], case: ['UPPERCASE', 'lowercase', 'Title Case']
    };
    const labels: Record<string, string> = {
        uuid: 'How many UUIDs? (1–50)', timestamp: 'Unix timestamp (seconds or milliseconds)', regex: 'Regular expression', password: '', lorem: 'Number of paragraphs (1–20)', color: 'HEX color', sql: 'SQL query', jwt: 'JWT token', json: 'JSON input', jsonmin: 'JSON input', jsondiff: 'First JSON object', diff: 'First text', csv: 'CSV or JSON input'
    };
    return <div className="app">
        <header className="topbar">
            <button className="brand" onClick={goHome}>
                <span className="brandmark">⌘</span>
                <span>devforge<span className="branddot">.</span></span>
            </button>
            <nav className="topnav">
                <button onClick={goHome}>Tools</button>
                <button onClick={() => {
        goHome();
        setCategory('Favorites');
    }}>Favorites</button>
                <a href="https://github.com" target="_blank" rel="noreferrer">GitHub <ExternalLink size={13}/></a>
            </nav>
            <div className="topactions">
                <button className="iconbutton" aria-label="Toggle theme" onClick={() => setDark(!dark)}>
                    {dark ? <Sun size={19}/> : <Moon size={19}/>}
                </button>
                <button className="iconbutton mobilemenu" aria-label="Open menu" onClick={() => setMenu(!menu)}>
                    {menu ? <X /> : <Menu />}
                </button>
            </div>
        </header>
        <div className="layout">
            <aside className={'sidebar ' + (menu ? 'show' : '')}>
                <div className="sidebarlabel">WORKSPACE</div>
                {categories.map(c => <button key={c} className={'sideitem ' + (!active && category === c ? 'chosen' : '')} onClick={() => {
        goHome();
        setCategory(c);
        setMenu(false);
    }}>
                    <span className="sideglyph">
                        {c === 'All tools' ? '▦' : c === 'Favorites' ? '☆' : c === 'Date & Time' ? '◷' : c === 'Security' ? '◇' : c === 'Design' ? '◐' : c === 'Data' ? '{}' : c === 'Encoding' ? '↗' : c === 'Text' ? 'Aa' : '✳'}
                    </span>
                    {c}
                    {c === 'Favorites' && favorites.length > 0 && <small>
                        {favorites.length}
                    </small>}
                </button>)}
                <div className="sidebottom"><span className="statusdot"/>All tools run in your browser.<br /><span className="muted">Private by design · Free forever</span></div>
            </aside>
            <main className="main">
                {!active ? <>
                    <div className="hero">
                        <div className="eyebrow"><span className="statusdot"/> YOUR EVERYDAY DEVELOPER WORKSPACE</div>
                        <h1>Good tools.<br /><span>Great flow.</span></h1>
                        <p>A thoughtfully crafted collection of developer essentials.<br className="desktop"/> Simple, fast, and always within reach.</p>
                        <div className="searchbox">
                            <Search size={20}/>
                            <input placeholder="Search tools, e.g. JSON, timezone, regex..." value={query} onChange={e => setQuery(e.target.value)}/>
                            <kbd>⌘ K</kbd>
                        </div>
                    </div>
                    <div className="sectionhead">
                        <div>
                            <div className="sectioneyebrow">EXPLORE</div>
                            <h2>
                                {category === 'All tools' ? 'All tools' : category}
                            </h2>
                        </div>
                        <span className="count">{filtered.length} tools</span>
                    </div>
                    <div className="grid">
                        {filtered.map(t => <article className="toolcard" key={t.id} onClick={() => openTool(t)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && openTool(t)}>
                            <div className="cardtop">
                                <span className="toolicon">
                                    {t.icon}
                                </span>
                                <button aria-label={'Favorite ' + t.name} className={'star ' + (favorites.includes(t.id) ? 'on' : '')} onClick={e => {
            e.stopPropagation();
            toggleFav(t.id);
        }}>
                                    <Star size={17} fill={favorites.includes(t.id) ? 'currentColor' : 'none'}/>
                                </button>
                            </div>
                            <h3>
                                {t.name}
                            </h3>
                            <p>
                                {t.description}
                            </p>
                            <div className="cardbottom">
                                <span>
                                    {t.category}
                                </span>
                                <ArrowRight size={17}/>
                            </div>
                        </article>)}
                    </div>
                    {!filtered.length && <div className="empty">No tools found. Try another search.</div>}
                    <footer>Made for developers, with care. <span>DevForge © {new Date().getFullYear()}</span></footer>
                </> : <>
                    <button className="back" onClick={goHome}><ArrowLeft size={16}/> All tools</button>
                    <div className="toolheading">
                        <div>
                            <div className="sectioneyebrow">
                                {active.category.toUpperCase()}
                            </div>
                            <h1>
                                {active.name}
                            </h1>
                            <p>
                                {active.description}
                            </p>
                        </div>
                        <button className={'favbutton ' + (favorites.includes(active.id) ? 'on' : '')} onClick={() => toggleFav(active.id)}>
                            <Star size={17} fill={favorites.includes(active.id) ? 'currentColor' : 'none'}/>
                            {favorites.includes(active.id) ? 'Saved' : 'Save'}
                        </button>
                    </div>
                    {active.id === 'formatter' ? (<Formatter />) : (<div className="workspace">
                        <div className="workspacebar">
                            <span className="workspacebadge"><span className="statusdot"/> Browser-based · Private</span>
                            <button className="reset" onClick={() => {
                setInput('');
                setSecondary('');
                setOutput('');
                setError('');
            }}><RotateCcw size={15}/> Clear</button>
                        </div>
                        {active.id === 'timezone' ? <div className="tzgrid">
                            <label>FROM TIME ZONE<select value={from} onChange={e => setFrom(e.target.value)}>
                                    {Array.from(new Set([localZone, ...zones])).map(z => <option key={z}>
                                        {z}
                                    </option>)}
                                </select></label>
                            <button className="swap" aria-label="Swap time zones" onClick={() => {
                setFrom(to);
                setTo(from);
            }}>
                                <ArrowLeftRight size={20}/>
                            </button>
                            <label>TO TIME ZONE<select value={to} onChange={e => setTo(e.target.value)}>
                                    {Array.from(new Set([localZone, ...zones])).map(z => <option key={z}>
                                        {z}
                                    </option>)}
                                </select></label>
                            <label className="datetime">DATE & TIME<input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)}/></label>
                            <button className="nowbutton" onClick={() => {
                setDateTime(localDateTime());
                setFrom(localZone);
            }}>Use my local time</button>
                        </div> : <>
                            {modes[active.id] && <div className="segments">
                                {modes[active.id].map(m => <button key={m} className={mode === m ? 'active' : ''} onClick={() => {
                setMode(m);
                setOutput('');
                setError('');
            }}>
                                    {m}
                                </button>)}
                            </div>}
                            {['gradient', 'shadow'].includes(active.id) ? <div className="controls">
                                <label>Primary color<input type="color" value={color1} onChange={e => setColor1(e.target.value)}/></label>
                                {active.id === 'gradient' ? <label>Second color<input type="color" value={color2} onChange={e => setColor2(e.target.value)}/></label> : <>
                                    <label>Y offset <input type="range" min="0" max="50" value={amount} onChange={e => setAmount(+e.target.value)}/>{amount}px</label>
                                    <label>Blur <input type="range" min="0" max="90" value={blur} onChange={e => setBlur(+e.target.value)}/>{blur}px</label>
                                    <label>Spread <input type="range" min="-20" max="30" value={spread} onChange={e => setSpread(+e.target.value)}/>{spread}px</label>
                                </>}
                                <div className="preview" style={active.id === 'gradient' ? { background: `linear-gradient(135deg, ${color1}, ${color2})` } : { boxShadow: `0 ${amount}px ${blur}px ${spread}px rgba(15,23,42,.18)` }}/>
                            </div> : active.id === 'password' ? <div className="controls">
                                <label>Password length: {passLength}<input type="range" min="8" max="64" value={passLength} onChange={e => setPassLength(+e.target.value)}/></label>
                                <label className="checklabel"><input type="checkbox" checked={includeSymbols} onChange={e => setIncludeSymbols(e.target.checked)}/> Include symbols</label>
                            </div> : <div className="inputgroup">
                                <label>
                                    {labels[active.id] || 'INPUT'}
                                </label>
                                {['uuid', 'timestamp', 'color', 'lorem'].includes(active.id) ? <input className="textinput" value={input} onChange={e => setInput(e.target.value)} placeholder={active.id === 'uuid' ? '1' : active.id === 'lorem' ? '3' : active.id === 'color' ? '#667eea' : '1762992000'}/> : <textarea spellCheck={false} value={input} onChange={e => setInput(e.target.value)} placeholder={active.id === 'jwt' ? 'Paste a JWT token...' : active.id === 'regex' ? 'e.g. [a-z]+' : active.id === 'csv' ? 'Paste CSV or JSON...' : 'Paste or type your content here...'}/>}
                            </div>}
                            {['diff', 'jsondiff', 'regex'].includes(active.id) && <div className="inputgroup">
                                <label>
                                    {active.id === 'regex' ? 'TEST TEXT' : 'SECOND INPUT'}
                                </label>
                                <textarea spellCheck={false} value={secondary} onChange={e => setSecondary(e.target.value)} placeholder="Paste comparison text..."/>
                                {active.id === 'regex' && <label>Flags <input className="flags" value={regexFlags} onChange={e => setRegexFlags(e.target.value)}/></label>}
                            </div>}
                        </>}
                        <div className="runrow">
                            <button className="primary" onClick={() => run()}>
                                {active.id === 'timezone' ? 'Convert time' : active.id === 'password' ? 'Generate password' : active.id === 'uuid' ? 'Generate UUIDs' : active.id === 'gradient' || active.id === 'shadow' ? 'Generate CSS' : active.id === 'regex' ? 'Test regex' : 'Run tool'} 
                                <ArrowRight size={17}/>
                            </button>
                            <span>Processed locally on your device</span>
                        </div>
                        {error && <div className="error" role="alert">
                            {error}
                        </div>}
                        {output !== '' && <div className="result">
                            <div className="resulthead">
                                <span>RESULT</span>
                                <button onClick={() => copy(output)}>
                                    {copied ? <Check size={15}/> : <Copy size={15}/>} 
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                            {['diff', 'jsondiff'].includes(active.id) ? <DiffResult lines={diffLines}/> : <pre>
                                {output}
                            </pre>}
                        </div>}
                    </div>)}
                    <div className="privacy">
                        <span>✦</span>
                        <div>
                            <strong>Private by design.</strong>
                            <p>Your input stays in your browser. We don't upload, log, or store the content you process.</p>
                        </div>
                    </div>
                    <footer>Made for developers, with care. v1.0.1 <span>DevForge © {new Date().getFullYear()}</span></footer>
                </>}
            </main>
        </div>
    </div>;
}
export default App;
