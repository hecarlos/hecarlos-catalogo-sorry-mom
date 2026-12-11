import { useState } from "react";
import {
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { auth, firebaseConfigured, storage } from "../firebase/config";
import {
  saveProduct,
  removeProduct,
  seedFirestore,
  uploadProductImage,
  fileToDataUrl,
  importFromSupplier,
  resolveImageUrl,
} from "../firebase/catalog";
import { ADMIN_EMAIL, SEED_PRODUCTS, formatPrice } from "../data/seed";
import { IMAGES } from "../data/images";

// Área da Gisele: só ela entra, com e-mail e senha. Sem Firebase
// configurado, mostra o passo a passo de ativação em vez do login.
export default function Admin({ products, onBack }) {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function doLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (cred.user.email !== ADMIN_EMAIL) {
        await signOut(auth);
        throw new Error("Este e-mail não é o da administradora do catálogo.");
      }
      setUser(cred.user);
      setPassword("");
    } catch (err) {
      setError(
        err.code === "auth/invalid-credential" ||
          err.code === "auth/wrong-password" ||
          err.code === "auth/user-not-found"
          ? "E-mail ou senha incorretos."
          : err.message || "Não consegui entrar. Tente de novo."
      );
    } finally {
      setBusy(false);
    }
  }

  if (!firebaseConfigured) {
    return (
      <div className="page">
        <header className="header">
          <img className="logo" src={IMAGES.logo} alt="Sorry Mom" />
          <div className="neon-line" />
        </header>
        <h1 className="brand-name" style={{ textAlign: "center" }}>
          Área da Gisele
        </h1>
        <div className="error">
          <strong>O login ainda não está ativo.</strong>
          <br />
          Falta criar o projeto no Firebase (gratuito) e preencher o arquivo
          .env com as chaves dele — veja o passo a passo no README do
          repositório. Depois disso, a Gisele entra aqui com o e-mail{" "}
          {ADMIN_EMAIL} e a senha dela, e consegue editar preço, foto e
          produtos sozinha.
        </div>
        <p style={{ textAlign: "center" }}>
          <button className="btn btn-ghost" onClick={onBack}>
            Voltar ao catálogo
          </button>
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page" style={{ maxWidth: 520 }}>
        <header className="header">
          <img className="logo" src={IMAGES.logo} alt="Sorry Mom" />
          <div className="neon-line" />
        </header>
        <h1 className="brand-name" style={{ textAlign: "center" }}>
          Área da Gisele
        </h1>
        <p className="hero">Só a administradora entra aqui.</p>
        {error ? <div className="error">{error}</div> : null}
        <form onSubmit={doLogin}>
          <div className="field">
            <label>E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-pink" type="submit" disabled={busy}>
            {busy ? "Entrando..." : "Entrar"}
          </button>
        </form>
        <p className="note" style={{ marginTop: 16 }}>
          No primeiro acesso, troque a senha padrão pela sua senha na tela
          seguinte (“Trocar minha senha”).
        </p>
        <p style={{ textAlign: "center", marginTop: 20 }}>
          <button className="btn btn-ghost" onClick={onBack}>
            Voltar ao catálogo
          </button>
        </p>
      </div>
    );
  }

  return (
    <AdminPanel user={user} products={products} onBack={onBack} onLogout={() => { signOut(auth); setUser(null); }} />
  );
}

function AdminPanel({ user, products, onBack, onLogout }) {
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn, okMsg) {
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await fn();
      if (okMsg) setMessage(okMsg);
    } catch (e) {
      setError(e.message || "Algo deu errado. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  function newProduct() {
    setEditing({
      id: `joia-${Date.now()}`,
      name: "",
      category: "Piercing",
      image: "",
      priceCents: null,
      placementFeeCents: null,
      promoText: "",
      notes: "",
      specs: [],
      variants: [],
      workPhotos: [],
      sourceUrl: "",
      order: Date.now(),
    });
  }

  async function doImport() {
    if (!importUrl.trim()) return;
    await run(async () => {
      const draft = await importFromSupplier(importUrl);
      setEditing(draft);
      setImportUrl("");
    }, "Joia importada do fornecedor — revise os dados e salve.");
  }

  return (
    <div className="page">
      <div className="admin-bar">
        <h1 className="brand-name" style={{ fontSize: 30 }}>
          Área da Gisele
        </h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            Ver catálogo
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>
            Sair
          </button>
        </div>
      </div>
      <p className="note">Logada como {user.email}. As mudanças aparecem para as clientes na hora.</p>
      {message ? <div className="ok">{message}</div> : null}
      {error ? <div className="error">{error}</div> : null}

      <ChangePassword user={user} />

      <h2 className="section-title">Importar do fornecedor</h2>
      <p className="note">
        Cole o link de um produto da Infinity Piercing e o catálogo puxa foto,
        especificações e variações. O preço do fornecedor é só referência — o
        preço da cliente é o que você definir abaixo.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          placeholder="https://www.infinitypiercing.com.br/products/..."
          value={importUrl}
          onChange={(e) => setImportUrl(e.target.value)}
        />
        <button className="btn btn-pink btn-sm" onClick={doImport} disabled={busy}>
          Importar
        </button>
      </div>

      <div className="admin-bar">
        <h2 className="section-title" style={{ margin: 0 }}>
          Produtos ({products.length})
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={() =>
              run(seedFirestore, "As 10 joias iniciais foram carregadas.")
            }
          >
            Carregar as 10 joias iniciais
          </button>
          <button className="btn btn-pink btn-sm" onClick={newProduct}>
            + Nova joia
          </button>
        </div>
      </div>

      <div className="admin-list">
        {products.map((p) => (
          <div className="admin-item" key={p.id}>
            {p.image ? <img src={p.image} alt={p.name} /> : null}
            <div className="grow">
              <strong>{p.name}</strong>
              <div className="note">
                {p.category} • {formatPrice(p.priceCents)}
                {p.workPhotos?.length ? ` • ${p.workPhotos.length} foto(s) de trabalho` : ""}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ ...p })}>
              Editar
            </button>
            <button
              className="btn btn-ghost btn-sm"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Excluir "${p.name}" do catálogo?`)) {
                  run(() => removeProduct(p.id), `"${p.name}" excluída.`);
                }
              }}
            >
              Excluir
            </button>
          </div>
        ))}
      </div>

      {editing ? (
        <ProductForm
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            setMessage(`"${saved.name}" salva.`);
          }}
          onError={setError}
        />
      ) : null}
    </div>
  );
}

function ChangePassword({ user }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function change(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const cred = EmailAuthProvider.credential(user.email, current);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, next);
      setMsg("Senha trocada com sucesso.");
      setCurrent("");
      setNext("");
    } catch {
      setErr("Não consegui trocar a senha. Confira a senha atual.");
    }
  }

  return (
    <details style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 16px", margin: "12px 0" }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>Trocar minha senha</summary>
      {msg ? <div className="ok">{msg}</div> : null}
      {err ? <div className="error">{err}</div> : null}
      <form onSubmit={change} style={{ marginTop: 12 }}>
        <div className="field">
          <label>Senha atual</label>
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </div>
        <div className="field">
          <label>Nova senha (mínimo 6 caracteres)</label>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} />
        </div>
        <button className="btn btn-pink btn-sm" type="submit">Trocar senha</button>
      </form>
    </details>
  );
}

function ProductForm({ product, onClose, onSaved, onError }) {
  const [form, setForm] = useState({
    ...product,
    priceReais:
      product.priceCents === null || product.priceCents === undefined
        ? ""
        : (product.priceCents / 100).toFixed(2).replace(".", ","),
    placementReais:
      product.placementFeeCents === null || product.placementFeeCents === undefined
        ? ""
        : (product.placementFeeCents / 100).toFixed(2).replace(".", ","),
    specsText: (product.specs || []).join("\n"),
  });
  const [busy, setBusy] = useState(false);
  const [mainLink, setMainLink] = useState("");
  const [workLink, setWorkLink] = useState("");

  function useMainLink() {
    const url = resolveImageUrl(mainLink);
    if (!url) {
      onError("Cole o link da foto do Drive ou um link direto de imagem.");
      return;
    }
    set("image", url);
    setMainLink("");
  }

  function useWorkLink() {
    const url = resolveImageUrl(workLink);
    if (!url) {
      onError("Cole o link da foto do Drive ou um link direto de imagem.");
      return;
    }
    if ((form.workPhotos || []).length >= 4) {
      onError("Cada joia aceita no máximo 4 fotos de trabalho.");
      return;
    }
    set("workPhotos", [...(form.workPhotos || []), url]);
    setWorkLink("");
  }

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function parseReais(text) {
    if (!text.trim()) return null;
    const value = Number(text.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(value)) return null;
    return Math.round(value * 100);
  }

  async function save() {
    setBusy(true);
    try {
      const toSave = {
        ...form,
        image: resolveImageUrl(form.image),
        workPhotos: (form.workPhotos || []).map(resolveImageUrl),
        priceCents: parseReais(form.priceReais),
        placementFeeCents: parseReais(form.placementReais),
        specs: form.specsText.split("\n").map((s) => s.trim()).filter(Boolean),
      };
      delete toSave.priceReais;
      delete toSave.placementReais;
      delete toSave.specsText;
      await saveProduct(toSave);
      onSaved(toSave);
    } catch (e) {
      onError(e.message || "Não consegui salvar.");
    } finally {
      setBusy(false);
    }
  }

  async function pickMainPhoto(file) {
    if (!file) return;
    try {
      const url = storage
        ? await uploadProductImage(form.id, file, "main")
        : await fileToDataUrl(file);
      set("image", url);
    } catch (e) {
      onError("Não consegui enviar a foto: " + e.message);
    }
  }

  async function addWorkPhoto(file) {
    if (!file) return;
    if ((form.workPhotos || []).length >= 4) {
      onError("Cada joia aceita no máximo 4 fotos de trabalho.");
      return;
    }
    try {
      const url = storage
        ? await uploadProductImage(form.id, file, "work")
        : await fileToDataUrl(file);
      set("workPhotos", [...(form.workPhotos || []), url]);
    } catch (e) {
      onError("Não consegui enviar a foto: " + e.message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2>{form.name || "Nova joia"}</h2>
          <div className="form-grid">
            <div className="field">
              <label>Nome da joia</label>
              <input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="field">
              <label>Categoria</label>
              <input value={form.category} onChange={(e) => set("category", e.target.value)} />
            </div>
            <div className="field">
              <label>Preço da cliente (R$) — vazio = “Preço sob consulta”</label>
              <input value={form.priceReais} onChange={(e) => set("priceReais", e.target.value)} placeholder="Ex.: 49,90" />
            </div>
            <div className="field">
              <label>Taxa de colocação (R$) — opcional</label>
              <input value={form.placementReais} onChange={(e) => set("placementReais", e.target.value)} placeholder="Ex.: 20,00" />
            </div>
            <div className="field full">
              <label>Promoção — opcional</label>
              <input value={form.promoText || ""} onChange={(e) => set("promoText", e.target.value)} placeholder="Ex.: 10% off nesta semana" />
            </div>
            <div className="field full">
              <label>Observações — opcional</label>
              <textarea rows={2} value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} />
            </div>
            <div className="field full">
              <label>Especificações — uma por linha</label>
              <textarea rows={5} value={form.specsText} onChange={(e) => set("specsText", e.target.value)} />
            </div>
          </div>

          <h3 className="section-title">Foto do produto (principal)</h3>
          {form.image ? (
            <img src={resolveImageUrl(form.image)} alt="Foto do produto" style={{ width: 160, height: 160, objectFit: "cover", borderRadius: 12, border: "1px solid var(--line)" }} />
          ) : (
            <p className="note">Sem foto do produto ainda.</p>
          )}
          <div style={{ marginTop: 10 }}>
            <label className="btn btn-ghost btn-sm" style={{ display: "inline-block" }}>
              {form.image ? "Trocar foto do produto" : "Adicionar foto do produto"}
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => pickMainPhoto(e.target.files[0])} />
            </label>
          </div>
          <div style={{ marginTop: 10 }}>
            <label>Ou cole o link da foto (Google Drive ou link direto)</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input
                value={mainLink}
                onChange={(e) => setMainLink(e.target.value)}
                placeholder="Cole aqui o link da foto do Drive"
                style={{ flex: 1 }}
              />
              <button className="btn btn-pink btn-sm" type="button" onClick={useMainLink}>
                Usar link
              </button>
            </div>
            <p className="note">
              No Drive: suba a foto na pasta do catálogo, compartilhe como
              “qualquer pessoa com o link” e cole o link aqui.
            </p>
          </div>

          <h3 className="section-title">
            Fotos dos seus trabalhos com esta joia (até 4)
          </h3>
          <div className="work-grid">
            {(form.workPhotos || []).map((url, i) => (
              <div key={i} style={{ position: "relative" }}>
                <img src={resolveImageUrl(url)} alt={`Trabalho ${i + 1}`} />
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={() =>
                    set("workPhotos", form.workPhotos.filter((_, j) => j !== i))
                  }
                >
                  Remover
                </button>
              </div>
            ))}
          </div>
          {(form.workPhotos || []).length < 4 ? (
            <>
              <div style={{ marginTop: 10 }}>
                <label className="btn btn-ghost btn-sm" style={{ display: "inline-block" }}>
                  + Adicionar foto de trabalho
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => addWorkPhoto(e.target.files[0])} />
                </label>
              </div>
              <div style={{ marginTop: 10 }}>
                <label>Ou cole o link da foto de trabalho (Drive ou link direto)</label>
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <input
                    value={workLink}
                    onChange={(e) => setWorkLink(e.target.value)}
                    placeholder="Cole aqui o link da foto do Drive"
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-pink btn-sm" type="button" onClick={useWorkLink}>
                    Usar link
                  </button>
                </div>
              </div>
            </>
          ) : null}

          <div className="modal-actions">
            <button className="btn btn-pink" onClick={save} disabled={busy}>
              {busy ? "Salvando..." : "Salvar joia"}
            </button>
            <button className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
