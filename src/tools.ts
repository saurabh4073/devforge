export type Tool = {
    id: string;
    name: string;
    category: string;
    description: string;
    icon: string;
};
export const tools: Tool[] = [
    {
        id: 'formatter', name: 'Formatter', category: 'Data', description: 'Format JSON, JavaScript, TypeScript, HTML, CSS, SQL, XML, and more.', icon: '{ }'
    },
    {
        id: 'jwt', name: 'JWT Decoder', category: 'Security', description: 'Inspect token headers and payloads locally.', icon: '◈'
    },
    {
        id: 'base64', name: 'Base64', category: 'Encoding', description: 'Encode or decode Unicode text.', icon: '64'
    },
    {
        id: 'url', name: 'URL Encoder', category: 'Encoding', description: 'Encode and decode URL components.', icon: '↗'
    },
    {
        id: 'uuid', name: 'UUID Generator', category: 'Generators', description: 'Generate secure random UUIDs.', icon: '⌘'
    },
    {
        id: 'timestamp', name: 'Unix Timestamp', category: 'Date & Time', description: 'Convert Unix seconds and milliseconds.', icon: '◷'
    },
    {
        id: 'timezone', name: 'Time Zone Converter', category: 'Date & Time', description: 'Convert local time, UTC, and global zones.', icon: '◎'
    },
    {
        id: 'regex', name: 'Regex Tester', category: 'Text', description: 'Test patterns and inspect matches.', icon: '.*'
    },
    {
        id: 'diff', name: 'Text Diff', category: 'Text', description: 'Compare two texts line by line.', icon: '≠'
    },
    {
        id: 'hash', name: 'Hash Generator', category: 'Security', description: 'Generate SHA-256 and SHA-512 hashes.', icon: '#'
    },
    {
        id: 'color', name: 'Color Converter', category: 'Design', description: 'Convert HEX, RGB, and HSL colors.', icon: '◐'
    },
    {
        id: 'csv', name: 'CSV ↔ JSON', category: 'Data', description: 'Convert CSV rows to JSON and back.', icon: '▤'
    },
    {
        id: 'password', name: 'Password Generator', category: 'Generators', description: 'Create strong random passwords.', icon: '✳'
    },
    {
        id: 'gradient', name: 'CSS Gradient', category: 'Design', description: 'Build linear CSS gradients.', icon: '◒'
    },
    {
        id: 'shadow', name: 'Box Shadow', category: 'Design', description: 'Preview and copy CSS box shadows.', icon: '▢'
    },
    {
        id: 'case', name: 'Text Case', category: 'Text', description: 'Uppercase, lowercase, and title case.', icon: 'Aa'
    },
    {
        id: 'lorem', name: 'Lorem Ipsum', category: 'Generators', description: 'Generate placeholder paragraphs.', icon: '¶'
    },
    {
        id: 'jsondiff', name: 'JSON Diff', category: 'Data', description: 'Compare JSON objects structurally.', icon: '{≠}'
    },
    {
        id: 'jsonmin', name: 'JSON Minifier', category: 'Data', description: 'Compress JSON without whitespace.', icon: '{·}'
    }
];
export const categories = ['All tools', 'Favorites', 'Data', 'Date & Time', 'Encoding', 'Security', 'Text', 'Generators', 'Design'];
