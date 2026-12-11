import { useState } from "react";
import { IMAGES } from "../data/images";
import { WHATSAPP_URL, formatPrice, whatsappLink } from "../data/seed";
import { resolveImageUrl } from "../firebase/catalog";

// Página pública do catálogo: grade de joias + detalhe ao clicar.
// A foto de cada cartão é a FOTO DO PRODUTO. Fotos de trabalho (em
// clientes) aparecem só dentro do detalhe, numa seção separada.
export default function Catalog({ products, onAdmin }) {
  const [selected, setSelected] = useState(null);

  return (
    <div className="page">
      <header className="header">
        <img className="logo" src={IMAGES.logo} alt="Sorry Mom — Tattoo • Piercing" />
        <div className="neon-line" />
        <p className="tagline">Tattoo • Piercing — Since 2018</p>
      </header>

      <p className="hero">
        Catálogo de piercings do estúdio Sorry Mom. Toque numa joia para ver
        as especificações e chame no WhatsApp para pedir a sua.
      </p>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <a
          className="btn btn-wa"
          href={whatsappLink("Olá! Vi o catálogo da Sorry Mom e quero uma joia.")}
          target="_blank"
          rel="noreferrer"
        >
          Chamar no WhatsApp — (51) 99363-7995
        </a>
      </div>

      <div className="grid">
        {products.map((p) => (
          <article
            className="card"
            key={p.id}
            onClick={() => setSelected(p)}
          >
            {p.image ? (
              <img src={resolveImageUrl(p.image)} alt={p.name} loading="lazy" />
            ) : (
              <div
                style={{
                  aspectRatio: "1 / 1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#777",
                  background: "#111",
                }}
              >
                Sem foto
              </div>
            )}
            <div className="card-body">
              <div className="card-category">{p.category || "Piercing"}</div>
              <div className="card-name">{p.name}</div>
              <div
                className={
                  "card-price" +
                  (p.priceCents === null || p.priceCents === undefined
                    ? " consulta"
                    : "")
                }
              >
                {formatPrice(p.priceCents)}
              </div>
              {p.promoText ? (
                <span className="card-promo">{p.promoText}</span>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      {selected ? (
        <ProductDetail product={selected} onClose={() => setSelected(null)} />
      ) : null}

      <footer className="footer">
        <div>
          Sorry Mom — Tattoo • Piercing, since 2018
        </div>
        <div>
          WhatsApp:{" "}
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
            (51) 99363-7995
          </a>
        </div>
        <div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ marginTop: 12 }}
            onClick={onAdmin}
          >
            Área da Gisele (admin)
          </button>
        </div>
      </footer>
    </div>
  );
}

function ProductDetail({ product, onClose }) {
  const [big, setBig] = useState(resolveImageUrl(product.image) || "");
  const workPhotos = (product.workPhotos || []).map(resolveImageUrl);
  const variants = product.variants || [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {big ? <img className="main" src={big} alt={product.name} /> : null}
        <div className="modal-body">
          <div className="card-category">{product.category || "Piercing"}</div>
          <h2>{product.name}</h2>
          <div className="card-price" style={{ fontSize: 22 }}>
            {formatPrice(product.priceCents)}
          </div>
          {product.placementFeeCents ? (
            <p className="note">
              Colocação: {formatPrice(product.placementFeeCents)}
            </p>
          ) : null}
          {product.promoText ? (
            <p>
              <span className="card-promo">{product.promoText}</span>
            </p>
          ) : null}
          {product.notes ? <p className="note">{product.notes}</p> : null}

          {variants.length > 0 ? (
            <>
              <h3 className="section-title">Variações</h3>
              <ul className="specs">
                {variants.map((v, i) => (
                  <li key={i}>
                    {v.label}
                    {v.sku ? ` — SKU ${v.sku}` : ""}
                    {v.supplierPriceCents
                      ? ` — ref. fornecedor ${formatPrice(v.supplierPriceCents)}`
                      : ""}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <h3 className="section-title">Especificações</h3>
          <ul className="specs">
            {(product.specs || []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>

          {workPhotos.length > 0 ? (
            <>
              <h3 className="section-title">
                Trabalhos da Gisele com esta joia
              </h3>
              <div className="work-grid">
                {workPhotos.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt={`Trabalho da Gisele com ${product.name}`}
                    onClick={() => setBig(url)}
                    style={{ cursor: "pointer" }}
                  />
                ))}
              </div>
            </>
          ) : null}

          <div className="modal-actions">
            <a
              className="btn btn-wa"
              href={whatsappLink(`Olá! Quero a joia ${product.name}.`)}
              target="_blank"
              rel="noreferrer"
            >
              Pedir esta joia no WhatsApp
            </a>
            <button className="btn btn-ghost" onClick={onClose}>
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
