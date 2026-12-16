(function () {
  "use strict";

  const aliases = {
    coins: ["coins", "coin", "gold", "money", "currency"],
    level: ["level", "playerlevel", "player_level"],
    souls: ["souls", "soul", "soulcount", "soul_count"],
    drinks: ["drinks", "drink", "drinkcount", "drink_count"],
    endings: ["endings", "ending", "endingflags", "ending_flags", "unlockedendings", "unlocked_endings"]
  };
  const defaults = {
    coins: 1250,
    level: 8,
    souls: 42,
    drinks: 6,
    endings: ["first_encounter"]
  };
  let saveData = structuredClone(defaults);

  const status = document.getElementById("status");
  const metadata = document.getElementById("metadata");
  const fields = document.getElementById("fields");
  const rawData = document.getElementById("raw-data");
  const fileInput = document.getElementById("file-input");
  const dropzone = document.getElementById("dropzone");

  function normalizeKey(key) {
    return key.toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function findPath(value, names, path = []) {
    if (!value || typeof value !== "object") return null;
    const normalizedNames = names.map(normalizeKey);
    for (const [key, child] of Object.entries(value)) {
      if (normalizedNames.includes(normalizeKey(key))) return [...path, key];
    }
    for (const [key, child] of Object.entries(value)) {
      const found = findPath(child, names, [...path, key]);
      if (found) return found;
    }
    return null;
  }

  function getAtPath(value, path) {
    return path.reduce((current, key) => current == null ? undefined : current[key], value);
  }

  function setAtPath(value, path, nextValue) {
    let target = value;
    for (const key of path.slice(0, -1)) target = target[key];
    target[path[path.length - 1]] = nextValue;
  }

  function pathFor(field) {
    return findPath(saveData, aliases[field]) || [field];
  }

  function render() {
    for (const field of Object.keys(aliases)) {
      const element = document.getElementById(field);
      const path = findPath(saveData, aliases[field]);
      const value = path ? getAtPath(saveData, path) : undefined;
      if (field === "endings") {
        element.value = JSON.stringify(value === undefined ? [] : value, null, 2);
      } else {
        element.value = value === undefined ? 0 : String(value);
      }
    }
    rawData.value = JSON.stringify(saveData, null, 2);
    fields.hidden = false;
  }

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function prettyBytes(bytes) {
    return `${bytes.toLocaleString()} bytes`;
  }

  function showMetadata(data) {
    const rows = [
      ["Save format version", data.saveGameVersion],
      ["UE4 package version", data.packageFileUE4Version],
      ["UE5 package version", data.packageFileUE5Version],
      ["Engine version", data.engineVersion
        ? `${data.engineVersion.major}.${data.engineVersion.minor}.${data.engineVersion.patch} · ${data.engineVersion.branch || "no branch"}`
        : "Not present in this header"],
      ["Save class", data.saveGameClassName || "(empty)"],
      ["Payload", prettyBytes(data.payloadLength)]
    ].filter(([, value]) => value !== undefined);

    metadata.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "Unreal SaveGame header";
    const list = document.createElement("dl");
    for (const [label, value] of rows) {
      const item = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = String(value);
      item.append(term, description);
      list.append(item);
    }
    const note = document.createElement("p");
    note.textContent = "This header was parsed locally. The game-specific binary payload is not decoded or rewritten; use a JSON save to edit values.";
    metadata.append(heading, list, note);
    metadata.hidden = false;
  }

  async function loadFile(file) {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const signature = new TextDecoder().decode(bytes.subarray(0, 4));
    metadata.hidden = true;
    if (signature === "GVAS") {
      const parsed = window.UnrealSaveParser.parseUnrealSaveHeader(bytes);
      showMetadata(parsed);
      showStatus(`${file.name}: header parsed. Native save editing is not supported; your current JSON data was not changed.`);
      document.getElementById("file-note").textContent = `${file.name} · ${prettyBytes(file.size)}`;
      return;
    }

    const text = new TextDecoder().decode(bytes);
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("This file is not valid JSON or a supported GVAS save.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("The save must contain a JSON object at its top level.");
    }
    saveData = parsed;
    render();
    document.getElementById("file-note").textContent = `${file.name} · ${prettyBytes(file.size)}`;
    showStatus(`Loaded ${file.name}. Unknown fields are preserved.`);
  }

  function updateField(event) {
    const field = event.currentTarget.id;
    const path = pathFor(field);
    let value;
    if (field === "endings") {
      try {
        value = JSON.parse(event.currentTarget.value);
        event.currentTarget.setCustomValidity("");
      } catch {
        event.currentTarget.setCustomValidity("Enter valid JSON for endings.");
        event.currentTarget.reportValidity();
        return;
      }
    } else {
      value = event.currentTarget.value === "" ? 0 : Number(event.currentTarget.value);
      if (!Number.isFinite(value)) {
        showStatus(`${field} must be a valid number.`, true);
        return;
      }
    }
    setAtPath(saveData, path, value);
    rawData.value = JSON.stringify(saveData, null, 2);
    showStatus("Changes are ready to download.");
  }

  for (const field of Object.keys(aliases)) {
    document.getElementById(field).addEventListener(
      field === "endings" ? "change" : "input",
      updateField
    );
  }

  document.getElementById("apply-json").addEventListener("click", () => {
    try {
      const parsed = JSON.parse(rawData.value);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Save data must be a JSON object.");
      }
      saveData = parsed;
      render();
      showStatus("Advanced JSON applied.");
    } catch (error) {
      showStatus(error.message || "Invalid JSON.", true);
    }
  });

  document.getElementById("download-button").addEventListener("click", () => {
    for (const field of Object.keys(aliases)) {
      const element = document.getElementById(field);
      if (!element.checkValidity()) {
        element.reportValidity();
        return;
      }
      if (field === "endings") {
        try {
          setAtPath(saveData, pathFor(field), JSON.parse(element.value));
        } catch {
          element.setCustomValidity("Enter valid JSON for endings.");
          element.reportValidity();
          return;
        }
      } else {
        setAtPath(saveData, pathFor(field), element.value === "" ? 0 : Number(element.value));
      }
    }
    const blob = new Blob([`${JSON.stringify(saveData, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "edited-save.json";
    link.click();
    URL.revokeObjectURL(url);
    showStatus("Your edited JSON save was downloaded.");
  });

  document.getElementById("reset-button").addEventListener("click", () => {
    saveData = structuredClone(defaults);
    document.getElementById("file-note").textContent = "JSON saves can be edited. GVAS files are inspected as read-only headers.";
    metadata.hidden = true;
    render();
    showStatus("Demo data loaded. Import a JSON save to get started.");
  });

  fileInput.addEventListener("change", async () => {
    try {
      await loadFile(fileInput.files[0]);
    } catch (error) {
      showStatus(error.message || "Could not read this file.", true);
    } finally {
      fileInput.value = "";
    }
  });

  dropzone.addEventListener("dragover", event => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop", async event => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
    try {
      await loadFile(event.dataTransfer.files[0]);
    } catch (error) {
      showStatus(error.message || "Could not read this file.", true);
    }
  });

  render();
})();
