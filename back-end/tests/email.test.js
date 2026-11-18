// The HTML version of emails: escaped, links as buttons
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.JWT_SECRET ||= "unit";
const { htmlEmail } = await import("../config/email.js");

test("text is escaped and a link on its own line becomes a button", () => {
    const html = htmlEmail({ subject: "Reset your password", text: "Hello <b>Amina</b>,\n\nOpen this link:\n\nhttps://example.test/reset-password?token=abc\n\nThanks" });
    assert.match(html, /Hello &lt;b&gt;Amina&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>Amina/);
    assert.match(html, /<a href="https:\/\/example.test\/reset-password\?token=abc" style="display:inline-block/);
    assert.match(html, />Reset your password</);
});

test("javascript: and other schemes are never turned into links", () => {
    const html = htmlEmail({ subject: "x", text: "javascript:alert(1)" });
    assert.doesNotMatch(html, /href="javascript/);
});
