// Acesso ao Firestore / Storage e importação do fornecedor.
// Sem Firebase configurado, estas funções não são chamadas: o site usa as
// joias iniciais embutidas e a admin fica em modo de ativação.
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { db, storage } from "./config";
import { SEED_PRODUCTS } from "../data/seed";

export function subscribeProducts(callback) {
  const q = query(collection(db, "products"), orderBy("order", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(items);
    },
    () => callback(SEED_PRODUCTS)
  );
}

export async function saveProduct(product) {
  const { id, ...data } = product;
  await setDoc(
    doc(db, "products", id),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function removeProduct(productId) {
  await deleteDoc(doc(db, "products", productId));
}

// Carrega as 10 joias iniciais no Firestore (primeira ativação).
export async function seedFirestore() {
  for (const p of SEED_PRODUCTS) {
    const { id, ...data } = p;
    await setDoc(doc(db, "products", id), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
}

export async function uploadProductImage(productId, file, kind) {
  // kind: "main" (foto do produto) ou "work" (foto de trabalho).
  const path = `products/${productId}/${kind}-${Date.now()}-${file.name}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function deleteStorageFile(url) {
  try {
    await deleteObject(ref(storage, url));
  } catch {
    // A foto pode ser data URI ou já ter sido apagada; segue sem travar.
  }
}

// Converte um link de compartilhamento do Google Drive para o link
// direto da imagem, que o navegador consegue exibir. Links diretos
// (ImgBB, Cloudinary, Google Fotos lh3 etc.) passam como estão.
// Ex.: drive.google.com/file/d/ID/view -> drive.google.com/uc?export=view&id=ID
export function resolveImageUrl(raw) {
  const url = (raw || "").trim();
  if (!url) return "";
  const driveFile = url.match(/drive\.google\.com\/file\/d\/([^/ ?#]+)/);
  if (driveFile) {
    return `https://drive.google.com/uc?export=view&id=${driveFile[1]}`;
  }
  const driveId = url.match(/drive\.google\.com\/.*[?&]id=([^&#]+)/);
  if (driveId) {
    return `https://drive.google.com/uc?export=view&id=${driveId[1]}`;
  }
  return url;
}

// Converte um arquivo de imagem para data URI (usado quando o Storage
// ainda não está ativo: a foto fica salva dentro do documento do produto).
export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Importação do fornecedor (Infinity Piercing) ----------
// O site do fornecedor é Shopify: a página do produto em .js devolve um
// JSON com título, descrição (com as especificações), imagens e variantes.
// A importação tenta buscar esse JSON direto do navegador. Se o navegador
// bloquear por CORS, a mensagem explica e a Gisele cadastra manual.
export async function importFromSupplier(rawUrl) {
  const clean = rawUrl.trim().replace(/\/$/, "");
  if (!clean.includes("infinitypiercing.com.br")) {
    throw new Error("O link precisa ser de um produto da Infinity Piercing.");
  }
  const url = clean.replace(/\.js$/, "").replace(/\.json$/, "") + ".js";
  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(
      "O navegador bloqueou a leitura do site do fornecedor (CORS). " +
        "Cadastre a joia manualmente com nome, foto e especificações."
    );
  }
  if (!res.ok) {
    throw new Error(
      "Não consegui ler esse link do fornecedor. Confira se a página do produto existe."
    );
  }
  const data = await res.json();
  const specs = parseSpecsFromHtml(data.description || "");
  const variants = (data.variants || []).map((v) => ({
    label: v.public_title || v.title || "",
    sku: v.sku || "",
    supplierPriceCents: typeof v.price === "number" ? v.price : null,
    imageUrl: v.featured_image ? v.featured_image.src : null,
  }));
  const images = (data.images || []).map((src) =>
    src.startsWith("http") ? src : `https:${src}`
  );
  const slug = (data.handle || `importado-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return {
    id: slug || `importado-${Date.now()}`,
    name: data.title || "Joia importada",
    category: (data.type || "Piercing").trim() || "Piercing",
    image: images[0] || "",
    priceCents: null,
    placementFeeCents: null,
    promoText: "",
    notes: "",
    specs,
    variants,
    workPhotos: [],
    sourceUrl: clean,
    supplierMinPriceCents:
      typeof data.price_min === "number" ? data.price_min : null,
    order: Date.now(),
  };
}

function parseSpecsFromHtml(html) {
  const text = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/h\d>|<\/p>|<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
  return text
    .split("\n")
    .map((line) => line.replace(/^[–\-•\s]+/, "").trim())
    .filter((line) => line.length > 1 && line.length < 200);
}
