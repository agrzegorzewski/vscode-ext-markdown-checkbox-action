import * as vscode from "vscode";

export interface CheckboxMatch {
    markerStart: number;
    markerEnd: number;
    checked: boolean;
}

const CHECKBOX_PATTERN =
    /^(\s*(?:>\s*)*(?:[-+*]|\d+[.)])\s+\[)([ xX])(\])/;

export function findCheckboxInLine(line: string): CheckboxMatch | undefined {
    const match = CHECKBOX_PATTERN.exec(line);
    if (!match) {
        return undefined;
    }

    const markerStart = match[1].length;
    return {
        markerStart,
        markerEnd: markerStart + 1,
        checked: /[xX]/.test(match[2]),
    };
}

export class MarkdownCheckboxCodeActionProvider
    implements vscode.CodeActionProvider
{
    provideCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range,
        _context: vscode.CodeActionContext,
        _token: vscode.CancellationToken,
    ): vscode.ProviderResult<vscode.CodeAction[]> {
        if (document.languageId !== "markdown") {
            return [];
        }

        for (
            let lineNumber = range.start.line;
            lineNumber <= range.end.line;
            lineNumber++
        ) {
            const checkbox = findCheckboxInLine(document.lineAt(lineNumber).text);
            if (!checkbox) {
                continue;
            }

            const nextValue = checkbox.checked ? " " : "x";
            const action = new vscode.CodeAction(
                checkbox.checked ? "Uncheck checkbox" : "Check checkbox",
                vscode.CodeActionKind.QuickFix,
            );
            const edit = new vscode.WorkspaceEdit();
            edit.replace(
                document.uri,
                new vscode.Range(
                    lineNumber,
                    checkbox.markerStart,
                    lineNumber,
                    checkbox.markerEnd,
                ),
                nextValue,
            );
            action.edit = edit;
            action.isPreferred = true;
            return [action];
        }

        return [];
    }
}

export function activate(context: vscode.ExtensionContext): void {
    const provider = vscode.languages.registerCodeActionsProvider(
        { language: "markdown" },
        new MarkdownCheckboxCodeActionProvider(),
        {
            providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
        },
    );

    context.subscriptions.push(provider);
}

export function deactivate(): void {}
