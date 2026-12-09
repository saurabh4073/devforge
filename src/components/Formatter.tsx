import { useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Download, Upload } from 'lucide-react';
/** Supported file types and the extensions used for downloads and uploads. */
const fileTypes = {
    json: '.json',
    javascript: '.js',
    typescript: '.ts',
    jsx: '.jsx',
    tsx: '.tsx',
    html: '.html',
    css: '.css',
    scss: '.scss',
    markdown: '.md',
    yaml: '.yaml',
    sql: '.sql',
    xml: '.xml'
} as const;
type FileType = keyof typeof fileTypes;
type Indentation = '2' | '4' | 'tab';
/** Infers the language from a filename, falling back to JSON for unknown extensions. */
function detectFileType(filename: string): FileType {
    const extension = filename.split('.').pop()?.toLowerCase();
    if (extension === 'yml') {
        return 'yaml';
    }
    const entry = Object.entries(fileTypes).find(([, suffix]) => suffix.slice(1) === extension);
    return (entry?.[0] as FileType | undefined) ?? 'json';
}
/** Formats code in the browser; libraries are loaded only when the user requests them. */
async function formatSource(source: string, fileType: FileType, indentation: Indentation): Promise<string> {
    const tabWidth = indentation === '4' ? 4 : 2;
    const useTabs = indentation === 'tab';
    if (fileType === 'json') {
        return JSON.stringify(JSON.parse(source), null, useTabs ? '\t' : tabWidth);
    }
    if (fileType === 'sql') {
        const { format } = await import('sql-formatter');
        return format(source, {
            language: 'sql',
            tabWidth,
            useTabs
        });
    }
    if (fileType === 'xml') {
        const { default: formatXml } = await import('xml-formatter');
        return formatXml(source, {
            indentation: useTabs ? '\t' : ' '.repeat(tabWidth),
            collapseContent: true,
            throwOnFailure: true
        });
    }
    const prettier = await import('prettier/standalone');
    const estree = await import('prettier/plugins/estree');
    const parserByType: Record<Exclude<FileType, 'json' | 'sql' | 'xml'>, string> = {
        javascript: 'babel',
        typescript: 'typescript',
        jsx: 'babel',
        tsx: 'typescript',
        html: 'html',
        css: 'css',
        scss: 'scss',
        markdown: 'markdown',
        yaml: 'yaml'
    };
    const parser = parserByType[fileType];
    let languagePlugin;
    switch (parser) {
        case 'babel':
            languagePlugin = await import('prettier/plugins/babel');
            break;
        case 'typescript':
            languagePlugin = await import('prettier/plugins/typescript');
            break;
        case 'html':
            languagePlugin = await import('prettier/plugins/html');
            break;
        case 'css':
        case 'scss':
            languagePlugin = await import('prettier/plugins/postcss');
            break;
        case 'markdown':
            languagePlugin = await import('prettier/plugins/markdown');
            break;
        default:
            languagePlugin = await import('prettier/plugins/yaml');
    }
    return prettier.format(source, {
        parser,
        plugins: [languagePlugin, estree],
        tabWidth,
        useTabs,
        singleQuote: true
    });
}
/** Downloads the formatted output with an extension matching the chosen language. */
function downloadFormatted(source: string, fileType: FileType): void {
    const file = new Blob([source], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `formatted${fileTypes[fileType]}`;
    anchor.click();
    URL.revokeObjectURL(url);
}
/** Renders the universal code formatter with file upload, language selection and copy/download. */
export default function Formatter() {
    const [fileType, setFileType] = useState<FileType>('json');
    const [indentation, setIndentation] = useState<Indentation>('2');
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [copied, setCopied] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    /** Reads a local text file and selects its formatter using the filename extension. */
    async function handleUpload(file?: File): Promise<void> {
        if (!file) {
            return;
        }
        try {
            const content = await file.text();
            setFileType(detectFileType(file.name));
            setInput(content);
            setOutput('');
            setError('');
        }
        catch {
            setError('Could not read the selected file.');
        }
    }
    /** Runs the selected formatter and displays any parsing errors inline. */
    async function handleFormat(): Promise<void> {
        setError('');
        setOutput('');
        if (!input.trim()) {
            setError('Paste code or upload a file to format.');
            return;
        }
        setBusy(true);
        try {
            setOutput(await formatSource(input, fileType, indentation));
        }
        catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to format this input.');
        }
        finally {
            setBusy(false);
        }
    }
    /** Copies the formatted text to the clipboard and shows brief confirmation. */
    async function handleCopy(): Promise<void> {
        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
        }
        catch {
            setError('Clipboard access is unavailable. Please select and copy the text.');
        }
    }
    /** Clears editor contents, results and error messages. */
    function handleClear(): void {
        setInput('');
        setOutput('');
        setError('');
    }
    return (<section className="workspace formatter-workspace">
      
        <div className="workspacebar">
        
            <span className="workspacebadge">● Browser-based · Private</span>
        
            <button className="reset" onClick={handleClear}>Clear</button>
      
        </div>

      
        <div className="formatter-controls">
        
            <label>
          FILE TYPE
                <select value={fileType} onChange={(event) => {
            setFileType(event.target.value as FileType);
            setOutput('');
        }}>
            
                    {Object.entries(fileTypes).map(([name, extension]) => (<option key={name} value={name}>
                        {name.toUpperCase()} ({extension})
                    </option>))}
          
                </select>
            </label>

        
            <label>
          INDENTATION
                <select value={indentation} onChange={(event) => setIndentation(event.target.value as Indentation)}>
            
                    <option value="2">2 spaces</option>
            
                    <option value="4">4 spaces</option>
            
                    <option value="tab">Tabs</option>
          
                </select>
            </label>

        
            <input ref={fileInput} type="file" className="visually-hidden" accept=".json,.js,.ts,.jsx,.tsx,.html,.css,.scss,.md,.yaml,.yml,.sql,.xml" onChange={(event) => {
            void handleUpload(event.target.files?.[0]);
            event.target.value = '';
        }}/>
        
            <button className="formatter-upload" onClick={() => fileInput.current?.click()}>
                <Upload size={16}/> Upload file
            </button>
      
        </div>

      
        <div className="formatter-editors">
        
            <label className="formatter-editor">
          
                <span>INPUT</span>
          
                <textarea spellCheck={false} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Paste your code here..."/>
        
            </label>

        
            <div className="formatter-editor">
          
                <span>FORMATTED OUTPUT</span>
          
                <pre aria-live="polite">
                    {output || 'Your formatted code will appear here.'}
                </pre>
        
            </div>
      
        </div>

      
        <div className="formatter-actions">
        
            <button className="primary" disabled={busy} onClick={() => void handleFormat()}>
          
                {busy ? 'Formatting...' : 'Format code'} 
                <ArrowRight size={16}/>
        
            </button>
        
            <button disabled={!output} onClick={() => void handleCopy()}>
          
                {copied ? <Check size={16}/> : <Copy size={16}/>}
          
                {copied ? 'Copied' : 'Copy'}
        
            </button>
        
            <button disabled={!output} onClick={() => downloadFormatted(output, fileType)}>
                <Download size={16}/> Download
            </button>
      
        </div>

      
        {error && <div className="error" role="alert">
            {error}
        </div>}
      
        <p className="formatter-note">Formatting happens on your device. Files are not uploaded.</p>
    
    </section>);
}
