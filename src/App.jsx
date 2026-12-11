import { useEffect, useState } from "react";
import Catalog from "./components/Catalog.jsx";
import Admin from "./components/Admin.jsx";
import { SEED_PRODUCTS } from "./data/seed";
import { firebaseConfigured } from "./firebase/config";
import { subscribeProducts } from "./firebase/catalog";

// Sem Firebase configurado, o catálogo mostra as 10 joias iniciais
// embutidas no site. Com Firebase, lê e escuta a coleção "products" —
// qualquer edição da Gisele aparece para as clientes na hora.
export default function App() {
  const [view, setView] = useState("catalog");
  const [products, setProducts] = useState(SEED_PRODUCTS);

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    return subscribeProducts((items) => {
      setProducts(items.length > 0 ? items : SEED_PRODUCTS);
    });
  }, []);

  const sorted = [...products].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  if (view === "admin") {
    return <Admin products={sorted} onBack={() => setView("catalog")} />;
  }
  return <Catalog products={sorted} onAdmin={() => setView("admin")} />;
}
