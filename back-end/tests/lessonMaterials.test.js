import { test } from "node:test";
import assert from "node:assert/strict";
import { MATERIAL_RE, MATERIAL_TYPES, materialType, mayUploadSoftware } from "../config/upload.js";

const name = (ext) => `0f8fad5b-d9cb-469f-a165-70867728950e.${ext}`;

test("lesson materials accept documents, pictures, archives, design files and installers", () => {
    for (const file of ["Slides.PPTX", "notes.docx", "photo.jpg", "project.zip", "poster.psd", "Photoshop_Set-Up.exe", "app.apk", "Tool.dmg"]) {
        assert.ok(materialType(file), file);
    }
    assert.equal(materialType("Photoshop_Set-Up.exe").kind, "software");
    assert.equal(materialType("poster.psd").kind, "design");
    assert.equal(materialType("photo.JPG").kind, "image");
});

test("files a browser could run as a page are refused", () => {
    for (const file of ["page.html", "image.svg", "script.js", "noextension", "run.bat", "tool.ps1"]) {
        assert.equal(materialType(file), null, file);
    }
    assert.equal(MATERIAL_RE.test(name("html")), false);
    assert.equal(MATERIAL_RE.test("../" + name("pdf")), false);
    for (const ext of Object.keys(MATERIAL_TYPES)) assert.ok(MATERIAL_RE.test(name(ext.slice(1))), ext);
});

test("only admins may upload installers", () => {
    assert.equal(mayUploadSoftware({ role: "admin" }), true);
    assert.equal(mayUploadSoftware({ role: "teacher" }), true);
    assert.equal(mayUploadSoftware({ role: "teacher", teacher: { videoAccess: { programs: false } } }), false);
    assert.equal(mayUploadSoftware({ role: "student" }), false);
    assert.equal(mayUploadSoftware(null), false);
});
