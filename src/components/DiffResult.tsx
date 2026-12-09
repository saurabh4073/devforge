import type { DiffLine } from '../diff';
export default function DiffResult({ lines }: {
    lines: DiffLine[];
}) {
    const added = lines.filter(l => l.kind === 'add').length;
    const removed = lines.filter(l => l.kind === 'remove').length;
    return <>
        <div className="diff-summary">
            <span className="diff-added">+{added} added</span>
            <span className="diff-removed">−{removed} removed</span>
            {!added && !removed && <span>No changes</span>}
        </div>
        <div className="diff-scroll" tabIndex={0} aria-label="Unified comparison">
            <table className="diff-table">
                <thead>
                    <tr>
                        <th>Old</th>
                        <th>New</th>
                        <th colSpan={2}>Text</th>
                    </tr>
                </thead>
                <tbody>
                    {lines.map((line, index) => <tr key={index} className={'diff-' + line.kind}>
                        <td className="diff-number">
                            {line.old}
                        </td>
                        <td className="diff-number">
                            {line.next}
                        </td>
                        <td className="diff-sign">
                            {line.kind === 'add' ? '+' : line.kind === 'remove' ? '−' : ' '}
                        </td>
                        <td className="diff-code">
                            {line.text}
                        </td>
                    </tr>)}
                </tbody>
            </table>
        </div>
    </>;
}
