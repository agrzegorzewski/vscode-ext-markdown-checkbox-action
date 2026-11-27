import * as assert from "assert";
import * as vscode from "vscode";

import {
    findCheckboxInLine,
    MarkdownCheckboxCodeActionProvider,
} from "../extension";

suite("Markdown checkbox code actions", () => {
    test("finds unchecked Markdown checkboxes", () => {
        const checkbox = findCheckboxInLine("- [ ] Unfinished");

        assert.ok(checkbox);
        assert.strictEqual(checkbox.checked, false);
        assert.strictEqual(checkbox.markerStart, 3);
        assert.strictEqual(checkbox.markerEnd, 4);
    });

    test("finds checked checkboxes with x or X", () => {
        assert.strictEqual(findCheckboxInLine("- [x] Done")?.checked, true);
        assert.strictEqual(findCheckboxInLine("- [X] Done")?.checked, true);
    });

    test("ignores lines that are not Markdown checkboxes", () => {
        assert.strictEqual(findCheckboxInLine("Plain text"), undefined);
        assert.strictEqual(findCheckboxInLine("- [q] Unsupported"), undefined);
    });

    test("offers a check action and replaces the marker", async () => {
        const document = await vscode.workspace.openTextDocument({
            language: "markdown",
            content: "- [ ] Task",
        });
        const provider = new MarkdownCheckboxCodeActionProvider();
        const context: vscode.CodeActionContext = {
            diagnostics: [],
            only: undefined,
            triggerKind: vscode.CodeActionTriggerKind.Invoke,
        };
        const cancellationSource = new vscode.CancellationTokenSource();

        try {
            const actions = await provider.provideCodeActions(
                document,
                new vscode.Range(0, 0, 0, 0),
                context,
                cancellationSource.token,
            );

            assert.ok(actions);
            assert.strictEqual(actions.length, 1);
            assert.strictEqual(actions[0].title, "Check checkbox");
            assert.ok(actions[0].edit);
            assert.strictEqual(await vscode.workspace.applyEdit(actions[0].edit), true);
            assert.strictEqual(document.getText(), "- [x] Task");
        } finally {
            cancellationSource.dispose();
        }
    });

    test("offers an uncheck action for a checked checkbox", async () => {
        const document = await vscode.workspace.openTextDocument({
            language: "markdown",
            content: "- [X] Task",
        });
        const provider = new MarkdownCheckboxCodeActionProvider();
        const context: vscode.CodeActionContext = {
            diagnostics: [],
            only: undefined,
            triggerKind: vscode.CodeActionTriggerKind.Invoke,
        };
        const cancellationSource = new vscode.CancellationTokenSource();

        try {
            const actions = await provider.provideCodeActions(
                document,
                new vscode.Range(0, 4, 0, 4),
                context,
                cancellationSource.token,
            );

            assert.ok(actions);
            assert.strictEqual(actions[0].title, "Uncheck checkbox");
            assert.ok(actions[0].edit);
            assert.strictEqual(await vscode.workspace.applyEdit(actions[0].edit), true);
            assert.strictEqual(document.getText(), "- [ ] Task");
        } finally {
            cancellationSource.dispose();
        }
    });
});
