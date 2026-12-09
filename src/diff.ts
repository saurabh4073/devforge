
export type DiffLine = {
    kind: 'equal' | 'add' | 'remove';
    text: string;
    old?: number;
    next?: number;
};

/**
 * Compares two texts using the Longest Common Subsequence algorithm.
 * Returns added, removed, and unchanged lines with line numbers.
 */
export function compareLines(
    before: string,
    after: string
): DiffLine[] {
    const split = (text: string): string[] => {
        return text === ''
            ? []
            : text.replace(/\r\n/g, '\n').split('\n');
    };

    const a = split(before);
    const b = split(after);
    const rows: DiffLine[] = [];

    let i = 0;
    let j = 0;
    let endA = a.length;
    let endB = b.length;

    const equal = () => {
        rows.push({
            kind: 'equal',
            text: a[i],
            old: ++i,
            next: ++j,
        });
    };

    const remove = () => {
        rows.push({
            kind: 'remove',
            text: a[i],
            old: ++i,
        });
    };

    const add = () => {
        rows.push({
            kind: 'add',
            text: b[j],
            next: ++j,
        });
    };

    // Process matching lines at the beginning.
    while (i < endA && j < endB && a[i] === b[j]) {
        equal();
    }

    // Identify matching lines at the end.
    while (
        endA > i &&
        endB > j &&
        a[endA - 1] === b[endB - 1]
    ) {
        endA--;
        endB--;
    }

    const n = endA - i;
    const m = endB - j;
    const startA = i;
    const startB = j;

    if (n && m) {
        // Prevent excessive browser memory consumption.
        if ((n + 1) * (m + 1) > 8000000) {
            throw new Error(
                'Comparison is too large. Compare smaller sections of the files.'
            );
        }

        const width = m + 1;
        const dp = new Uint32Array((n + 1) * width);

        // Build the longest common subsequence matrix.
        for (let x = n - 1; x >= 0; x--) {
            for (let y = m - 1; y >= 0; y--) {
                const k = x * width + y;

                if (a[startA + x] === b[startB + y]) {
                    dp[k] = 1 + dp[k + width + 1];
                } else {
                    dp[k] = Math.max(
                        dp[k + width],
                        dp[k + 1]
                    );
                }
            }
        }

        // Identify added, removed, and unchanged lines.
        while (i < endA && j < endB) {
            const k =
                (i - startA) * width + j - startB;

            if (a[i] === b[j]) {
                equal();
            } else if (dp[k + width] >= dp[k + 1]) {
                remove();
            } else {
                add();
            }
        }
    }

    // Process remaining removed lines.
    while (i < endA) {
        remove();
    }

    // Process remaining added lines.
    while (j < endB) {
        add();
    }

    // Restore matching lines at the end.
    while (i < a.length) {
        equal();
    }

    return rows;
}

/**
 * Compares two JSON documents.
 * Ignores whitespace and object key ordering.
 * Preserves array ordering and JSON values.
 */
export function compareJson(
    before: string,
    after: string
): DiffLine[] {
    const format = (source: string): string => {
        return JSON.stringify(
            JSON.parse(source),
            (_key, value: unknown) => {
                if (
                    value !== null &&
                    typeof value === 'object' &&
                    !Array.isArray(value)
                ) {
                    const object =
                        value as Record<string, unknown>;

                    return Object.fromEntries(
                        Object.keys(object)
                            .sort()
                            .map((key) => [
                                key,
                                object[key],
                            ])
                    );
                }

                return value;
            },
            2
        );
    };

    const formattedBefore = format(before);
    const formattedAfter = format(after);

    return compareLines(
        formattedBefore,
        formattedAfter
    );
}
