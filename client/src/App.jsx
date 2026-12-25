import { useEffect, useRef, useState } from "react";
import AnnouncementBar from "./components/AnnouncementBar.jsx";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import PagePreloader from "./components/PagePreloader.jsx";
import FeatureBar from "./components/FeatureBar.jsx";
import NewArrivals from "./components/NewArrivals.jsx";
import CategoryGrid from "./components/CategoryGrid.jsx";
import BrandStory from "./components/BrandStory.jsx";
import Sustainability from "./components/Sustainability.jsx";
import Testimonials from "./components/Testimonials.jsx";
import Lookbook from "./components/Lookbook.jsx";
import Newsletter from "./components/Newsletter.jsx";
import Footer from "./components/Footer.jsx";

import { StoreProvider, useStore } from "./context/StoreContext.jsx";
import { readStoredJson, writeStoredJson } from "./utils/storage.js";
import { createOrder, isApiConfigured, syncCart, fetchCustomerOrders, fetchHomepage, fetchHomepagePreview, fetchCollectionPage, fetchCollectionPagePreview } from "./api/api.js";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import AuthPage from "./components/AuthPage.jsx";
import ResetPassword from "./components/ResetPassword.jsx";
import AdminApp from "./components/AdminApp.jsx";
import {
  AccountPage,
  CheckoutPage,
  ContactPage,
  FilmModal,
  OrderDetailPage,
  OrdersPage,
} from "./components/CommerceExtras.jsx";
import {
  CartDrawer,
  CartPage,
  CollectionDetail,
  CollectionsPage,
  EditorialPage,
  JournalPage,
  OrderSuccess,
  PolicyPage,
  ProductPage,
  QuickView,
  SearchOverlay,
  ShopPage,
  ShopTheLook,
  SizeFinder,
  TrackingPage,
  WishlistPage,
  collections,
} from "./components/Commerce.jsx";
import AboutPage from "./components/AboutPage.jsx";
import WhatsAppFloat from "./components/WhatsAppFloat.jsx";
import useDocumentMeta from "./utils/useDocumentMeta.js";
import { initAnalytics } from "./utils/analytics.js";

function currentRoute() {
  return window.location.hash.startsWith("#/") ? window.location.hash.slice(2) : "";
}

function replaceHomepageBrand(content, field = "") {
  if (typeof content === "string") {
    if (/id|slug|href|url|image|src|handle/i.test(field)) return content;
    return field === "tagline" ? "ELEGANCE X VERSTALITY" : content.replaceAll("NOVA", "ÉLVERA");
  }
  if (Array.isArray(content)) return content.map((value) => replaceHomepageBrand(value, field));
  if (content && typeof content === "object") {
    return Object.fromEntries(Object.entries(content).map(([key, value]) => [key, replaceHomepageBrand(value, key)]));
  }
  return content;
}

function Storefront() {
  const { products, productsLoading, cart, cartCount, wishlist, addToCart, updateQuantity, saveOrder, orders, replaceOrders, replaceCart, toast } = useStore();
  const [customer, setCustomer] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("nova_customer")) || null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem("nova_customer_token");
    localStorage.removeItem("nova_customer");
    setCustomer(null);
    replaceOrders([]);
    replaceCart([]);
  };

  const [route, setRoute] = useState(currentRoute);
  const [showPagePreloader] = useState(() => currentRoute() === "");
  const routeRef = useRef(route);

  const pathname = route.split("?")[0];

  useEffect(() => { initAnalytics(); }, []);

  const metaByRoute = {
    "": { title: "ÉLVERA — Modern Fits for a Better Tomorrow", description: "Considered streetwear made from sustainable fabrics. Free shipping over $75, easy 30-day returns." },
    shop: { title: "Shop All — NOVA", description: "Browse every NOVA piece — tops, bottoms, outerwear and accessories." },
    sale: { title: "Sale — NOVA", description: "Seasonal markdowns on NOVA essentials. Limited sizes." },
    collections: { title: "Collections — NOVA", description: "Explore NOVA collections and curated edits." },
    journal: { title: "Journal — NOVA", description: "Style notes, fabric stories and behind-the-scenes from the NOVA studio." },
    about: { title: "Our Story — NOVA", description: "NOVA is more than clothing — real stories, sustainable materials, a better future." },
    contact: { title: "Contact — NOVA", description: "Questions about an order, sizing or returns? Talk to the NOVA team." },
    wishlist: { title: "Wishlist — NOVA", description: "Pieces you've saved for later." },
    cart: { title: "Your Bag — NOVA", description: "Review your bag and check out." },
    checkout: { title: "Checkout — NOVA", description: "Secure checkout with NOVA." },
    auth: { title: "Sign in — NOVA", description: "Sign in or create your NOVA account." },
  };
  const routeMeta = metaByRoute[pathname] || { title: "NOVA — Modern Fits for a Better Tomorrow", description: "Considered streetwear made from sustainable fabrics." };
  useDocumentMeta({ ...routeMeta, path: pathname === "" ? "/" : `/${pathname}` });
  const routeScrollPositions = useRef(new Map());
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickView, setQuickView] = useState(null);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [sizeTarget, setSizeTarget] = useState(null);
  const [recommendedSizes, setRecommendedSizes] = useState({});
  const [lookOpen, setLookOpen] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const [latestOrder, setLatestOrder] = useState(null);
  const [homepageContent, setHomepageContent] = useState(null);
  const [homepagePreviewError, setHomepagePreviewError] = useState("");
  const homepageUrlParams = new URLSearchParams(window.location.search);
  const homepagePreviewToken = homepageUrlParams.get("homepagePreview");
  const homepageSectionPreview = homepagePreviewToken ? homepageUrlParams.get("section") : null;
  const [collectionPageContent, setCollectionPageContent] = useState(null);
  const [collectionPagePreviewError, setCollectionPagePreviewError] = useState("");
  const collectionPagePreviewToken = homepageUrlParams.get("collectionPreview");

  useEffect(() => {
    let active = true;
    const loadHomepage = homepagePreviewToken
      ? fetchHomepagePreview(homepagePreviewToken)
      : fetchHomepage();
    loadHomepage.then((result) => {
      if (active) setHomepageContent(replaceHomepageBrand(result.content));
    }).catch((error) => {
      if (!active) return;
      if (homepagePreviewToken) {
        setHomepagePreviewError(error.message || "This homepage preview could not be loaded.");
      } else {
        console.error("Failed to load published homepage content:", error);
      }
    });
    return () => { active = false; };
  }, [homepagePreviewToken]);

  useEffect(() => {
    if (pathname !== "collections" && !pathname.startsWith("collections/")) return undefined;
    let active = true;
    const loadCollectionPage = collectionPagePreviewToken
      ? fetchCollectionPagePreview(collectionPagePreviewToken)
      : fetchCollectionPage();
    loadCollectionPage.then((result) => {
      if (active) setCollectionPageContent(result.content);
    }).catch((error) => {
      if (!active) return;
      if (collectionPagePreviewToken) {
        setCollectionPagePreviewError(error.message || "This collection page preview could not be loaded.");
      } else {
        console.error("Failed to load published collection page content:", error);
      }
    });
    return () => { active = false; };
  }, [pathname, collectionPagePreviewToken]);

  useEffect(() => {
    if (!homepageSectionPreview || !homepagePreviewToken || (!homepageContent && !homepagePreviewError)) return undefined;

    let observer;
    const getPreviewSection = () => homepageSectionPreview === "footer"
      ? document.querySelector(".footer")
      : document.querySelector(".home-page--section-preview > section");
    let section = getPreviewSection();

    const reportHeight = () => {
      section = getPreviewSection();
      const height = section ? Math.ceil(section.getBoundingClientRect().height) : 180;
      window.parent.postMessage({ type: "nova-homepage-section-preview-size", height }, "*");
    };
    const handlePreviewRequest = (event) => {
      if (event.source === window.parent && event.data?.type === "nova-homepage-section-preview-request-size") {
        reportHeight();
      }
    };

    if (section && "ResizeObserver" in window) {
      observer = new ResizeObserver(reportHeight);
      observer.observe(section);
    }
    window.addEventListener("message", handlePreviewRequest);
    reportHeight();
    document.fonts?.ready.then(reportHeight);
    window.addEventListener("load", reportHeight);

    return () => {
      observer?.disconnect();
      window.removeEventListener("message", handlePreviewRequest);
      window.removeEventListener("load", reportHeight);
    };
  }, [homepageContent, homepagePreviewError, homepagePreviewToken, homepageSectionPreview]);

  useEffect(() => {
    if (customer) {
      const token = localStorage.getItem("nova_customer_token");
      if (token) {
        syncCart(token, cart).catch(console.error);
      }
    }
  }, [cart, customer]);

  useEffect(() => {
    if (customer) {
      const token = localStorage.getItem("nova_customer_token");
      if (token) {
        fetchCustomerOrders(token)
          .then(orders => {
            if (Array.isArray(orders)) replaceOrders(orders);
          })
          .catch(console.error);
      }
    }
  }, [customer]);

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = previousRestoration; };
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      if (hash && !hash.startsWith("#/")) return;
      const nextRoute = currentRoute();
      routeScrollPositions.current.set(routeRef.current.split("?")[0], window.scrollY);
      routeRef.current = nextRoute;
      setRoute(nextRoute);
      setCartOpen(false);
      setSearchOpen(false);
      setQuickView(null);
      setSizeOpen(false);
      setLookOpen(false);
      setFilmOpen(false);
    };
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);

  useEffect(() => {
    const pathname = route.split("?")[0];
    if (pathname.startsWith("product/")) {
      window.scrollTo({ left: 0, top: 0, behavior: "instant" });
      return;
    }
    if (pathname === "shop" || pathname === "sale" || pathname === "search" || pathname.startsWith("collections/")) {
      const scrollTop = routeScrollPositions.current.get(pathname) || 0;
      const frame = window.requestAnimationFrame(() => window.scrollTo({ left: 0, top: scrollTop, behavior: "instant" }));
      return () => window.cancelAnimationFrame(frame);
    }
  }, [route]);

  useEffect(() => {
    document.body.classList.toggle("store-overlay-open", cartOpen || searchOpen || Boolean(quickView) || sizeOpen || lookOpen || filmOpen);
    return () => document.body.classList.remove("store-overlay-open");
  }, [cartOpen, searchOpen, quickView, sizeOpen, lookOpen, filmOpen]);

  const navigate = (path = "") => {
    window.location.hash = path ? `/${path}` : "/";
    setCartOpen(false);
    setQuickView(null);
    setSearchOpen(false);
    setLookOpen(false);
    setFilmOpen(false);
  };

  const [, queryString = ""] = route.split("?");
  const params = new URLSearchParams(queryString);
  const category = params.get("category") || (pathname === "sale" ? "Sale" : "All");
  const query = params.get("q") || "";
  const sortBy = params.get("sort") || "featured";
  const productSlug = pathname.startsWith("product/") ? pathname.slice("product/".length) : "";
  const product = products.find((item) => item.slug === productSlug);
  const collectionSlug = pathname.startsWith("collections/") ? pathname.slice("collections/".length) : "";
  const collection = collections.find((item) => item.slug === collectionSlug);
  const articleSlug = pathname.startsWith("journal/") ? pathname.slice("journal/".length) : "";
  const articlePage = pathname === "journal" || Boolean(articleSlug);

  const renderHomepageSection = (section) => {
    if (!section.enabled) return null;
    switch (section.id) {
      case "hero":
        return <Hero key={section.id} content={section} onWatchVideo={() => setFilmOpen(true)} />;
      case "featureBar":
        return <FeatureBar key={section.id} content={section} />;
      case "newArrivals": {
        const selectedProducts = section.productSlugs?.length
          ? section.productSlugs.map((slug) => products.find((item) => item.slug === slug)).filter(Boolean)
          : products.filter((item) => item.newArrival || item.featured).slice(0, 5);
        return <NewArrivals
          key={section.id}
          products={selectedProducts}
          loading={productsLoading}
          onQuickView={openQuickView}
          onViewAll={() => navigate(section.buttonHref || "shop?edit=new-arrivals")}
          content={section}
        />;
      }
      case "categories":
        return <CategoryGrid
          key={section.id}
          content={section}
          onExplore={() => navigate(section.buttonHref || "shop")}
          onCategorySelect={(item) => navigate(item === "Sale" ? "sale" : `shop?category=${encodeURIComponent(item)}`)}
        />;
      case "brandStory":
        return <BrandStory key={section.id} content={section} />;
      case "sustainability":
        return <Sustainability key={section.id} content={section} />;
      case "testimonials":
        return <Testimonials key={section.id} content={section} />;
      case "lookbook":
        return <Lookbook key={section.id} content={section} onShopLook={() => setLookOpen(true)} />;
      case "newsletter":
        return <Newsletter key={section.id} content={section} />;
      default:
        return null;
    }
  };

  const renderHomepageSections = (sections) => {
    const visibleSections = sections.filter((section) => !homepageSectionPreview || section.id === homepageSectionPreview);
    return visibleSections.map((section, index) => {
      const nextSection = visibleSections[index + 1];
      if (section.id === "hero" && nextSection?.id === "featureBar") {
        return (
          <div className="home-hero" key="hero-feature-bar">
            {renderHomepageSection(section)}
            {renderHomepageSection(nextSection)}
          </div>
        );
      }
      if (section.id === "featureBar" && visibleSections[index - 1]?.id === "hero") return null;
      return renderHomepageSection(section);
    });
  };

  useEffect(() => {
    const section = pathname === "" ? params.get("section") : null;
    if (!section) return undefined;
    const frame = window.requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView({ behavior: "smooth" }));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, queryString]);

  useEffect(() => {
    const pendingSelector = ".reveal-up:not(.is-revealed), .reveal-mask:not(.is-revealed), .reveal-clip:not(.is-revealed)";
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    document.querySelectorAll(pendingSelector).forEach((el) => observer.observe(el));

    // Fallback for embedded webviews where IntersectionObserver never fires:
    // sweep with getBoundingClientRect on scroll/resize/interval instead.
    let raf = 0;
    const sweep = () => {
      raf = 0;
      document.querySelectorAll(pendingSelector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 40 && rect.bottom > 40) {
          el.classList.add("is-revealed");
          observer.unobserve(el);
        }
      });
    };
    const requestSweep = () => {
      if (!raf) raf = window.requestAnimationFrame(sweep);
    };
    window.addEventListener("scroll", requestSweep, { passive: true });
    window.addEventListener("resize", requestSweep);
    const sweepTimer = window.setTimeout(sweep, 600);
    const sweepInterval = window.setInterval(() => {
      sweep();
      if (!document.querySelector(pendingSelector)) window.clearInterval(sweepInterval);
    }, 900);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", requestSweep);
      window.removeEventListener("resize", requestSweep);
      window.clearTimeout(sweepTimer);
      window.clearInterval(sweepInterval);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [pathname, homepageContent, productsLoading, products]);

  const openQuickView = (item) => {
    if (item?.look) {
      setLookOpen(true);
      return;
    }
    setQuickView(item);
  };

  const openSizeFinder = (target) => {
    setSizeTarget(target);
    setSizeOpen(true);
  };

  const placeOrder = async ({ form, lines, subtotal, shipping, discount, couponCode }) => {
    const orderRequest = isApiConfigured() ? await createOrder({
      customer: { name: form.name, email: form.email, phone: form.phone },
      shippingAddress: { address: form.address, city: form.city, state: form.state, postal: form.postal },
      paymentMethod: form.payment === "Cash on delivery" ? "cash_on_delivery" : "pay_on_delivery",
      items: lines.map((line) => ({ slug: line.product.slug, size: line.size, color: line.color, quantity: line.quantity })),
      couponCode: couponCode || undefined,
    }) : null;
    const order = {
      id: orderRequest?.order.orderNumber || `NV-${Date.now().toString().slice(-7)}`,
      email: form.email,
      name: form.name,
      total: orderRequest?.order.total ?? Math.max(0, subtotal + shipping - (discount || 0)),
      lines,
      status: orderRequest?.order.status || "Confirmed",
      progress: orderRequest?.order.progress || 2,
      createdAt: orderRequest?.order.createdAt || new Date().toISOString(),
      source: orderRequest ? "server" : "local",
    };
    saveOrder(order);
    lines.forEach((line) => updateQuantity(line.id, line.size, 0, line.color));
    setLatestOrder(order);
    navigate(`success?order=${order.id}`);
  };

  const orderId = params.get("order");
  const successOrder = latestOrder || orders.find((item) => item.id === orderId);

  if (pathname === "admin" || pathname.startsWith("admin/")) {
    return <AdminApp route={route} onNavigate={navigate} />;
  }

  return (
    <>
      {!homepageSectionPreview && showPagePreloader && <PagePreloader />}
      {!homepageSectionPreview && pathname !== "auth" && (
        <>
          {((pathname === "" && homepagePreviewToken && homepageContent) || ((pathname === "collections" || pathname.startsWith("collections/")) && collectionPagePreviewToken && collectionPageContent)) && <div className="homepage-preview-banner">Draft preview — not visible to shoppers</div>}
          <AnnouncementBar />
          <Navbar
            customer={customer}
            onLogout={handleLogout}
            route={route}
            transparent={pathname === ""}
            cartCount={cartCount}
            wishlistCount={wishlist.length}
            onNavigate={navigate}
            onSearch={() => setSearchOpen(true)}
            onCart={() => setCartOpen(true)}
            onWishlist={() => navigate("wishlist")}
          />
        </>
      )}
      <ErrorBoundary>
        {pathname === "" ? (
        <main id="top" className={`home-page${homepageSectionPreview ? " home-page--section-preview" : ""}`}>
          {homepagePreviewToken && homepagePreviewError ? (
            <p className="homepage-preview-message" role="alert">{homepagePreviewError}</p>
          ) : homepagePreviewToken && !homepageContent ? (
            <p className="homepage-preview-message" role="status">Loading draft preview…</p>
          ) : homepageContent ? (
            renderHomepageSections(homepageContent.sections)
          ) : (
            <>
              <div className="home-hero">
                <Hero onWatchVideo={() => setFilmOpen(true)} />
                <FeatureBar />
              </div>
              <NewArrivals
                products={products.filter((item) => item.newArrival || item.featured).slice(0, 5)}
                loading={productsLoading}
                onQuickView={openQuickView}
                onViewAll={() => navigate("shop?edit=new-arrivals")}
              />
              <CategoryGrid onCategorySelect={(item) => navigate(item === "Sale" ? "sale" : `shop?category=${item}`)} />
              <BrandStory />
              <Sustainability />
              <Testimonials />
              <Lookbook onShopLook={() => setLookOpen(true)} />
              <Newsletter />
            </>
          )}
        </main>
      ) : pathname === "search" ? (
        <ShopPage category="All" query={query} sortBy={sortBy} routePath={pathname} queryString={queryString} onQuickView={openQuickView} />
      ) : pathname === "shop" || pathname === "sale" ? (
        <ShopPage category={category} query={query} sortBy={sortBy} routePath={pathname} queryString={queryString} onQuickView={openQuickView} />
      ) : pathname === "auth" ? (
        <AuthPage onNavigate={navigate} onLogin={setCustomer} />
      ) : pathname === "reset-password" ? (
        <ResetPassword onNavigate={navigate} />
      ) : pathname === "wishlist" ? (
        <WishlistPage onQuickView={openQuickView} onNavigate={navigate} />
      ) : pathname === "cart" ? (
        <CartPage onNavigate={navigate} />
      ) : pathname === "checkout" ? (
        <CheckoutPage onPlaceOrder={placeOrder} />
      ) : pathname === "tracking" ? (
        <TrackingPage orders={orders} />
      ) : pathname === "success" ? (
        <OrderSuccess order={successOrder} onNavigate={navigate} />
      ) : pathname === "collections" ? (
        collectionPagePreviewToken && collectionPagePreviewError ? (
          <p className="homepage-preview-message" role="alert">{collectionPagePreviewError}</p>
        ) : collectionPagePreviewToken && !collectionPageContent ? (
          <p className="homepage-preview-message" role="status">Loading draft preview…</p>
        ) : (
          <CollectionsPage content={collectionPageContent} />
        )
      ) : collection ? (
        <CollectionDetail
          collection={{
            ...collection,
            productSlugs: collectionPageContent?.collections.find((item) => item.slug === collection.slug)?.productSlugs,
          }}
          routePath={pathname}
          queryString={queryString}
          onQuickView={openQuickView}
        />
      ) : articlePage ? (
        <JournalPage articleSlug={articleSlug} />
      ) : pathname === "about" ? (
        <AboutPage onNavigate={navigate} />
      ) : pathname === "contact" ? (
        <ContactPage />
      ) : pathname === "account" ? (
        <AccountPage orders={orders} onNavigate={navigate} />
      ) : pathname === "account/orders" ? (
        <OrdersPage orders={orders} onNavigate={navigate} />
      ) : pathname.startsWith("account/orders/") ? (
        <OrderDetailPage orderId={pathname.slice("account/orders/".length)} orders={orders} onNavigate={navigate} />
      ) : pathname.startsWith("policy/") ? (
        <PolicyPage slug={pathname.slice("policy/".length)} />
      ) : product ? (
        <ProductPage
          key={product.id}
          product={product}
          onQuickView={openQuickView}
          onFindSize={() => openSizeFinder(product)}
          onBuyNow={() => navigate("checkout")}
          onOpenCart={() => setCartOpen(true)}
          recommendedSize={recommendedSizes[product.id]}
        />
      ) : (
        <EditorialPage
          title="A considered wardrobe."
          eyebrow="NOVA / NOT FOUND"
          image="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1800&q=90"
          copy="We couldn't find that page. There are still good things to discover."
          onNavigate={navigate}
        />
      )}
      </ErrorBoundary>
      {(!homepageSectionPreview || homepageSectionPreview === "footer") && pathname !== "auth" && (
        <Footer content={homepageContent?.footer} />
      )}

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onNavigate={navigate} />
      <SearchOverlay
        open={searchOpen}
        initialQuery={pathname === "search" ? query : ""}
        onClose={() => setSearchOpen(false)}
        onSubmit={(value) => navigate(`search?q=${encodeURIComponent(value)}`)}
      />
      {quickView && <QuickView
        key={quickView.id}
        product={quickView}
        recommendedSize={recommendedSizes[quickView.id]}
        onClose={() => setQuickView(null)}
        onAdd={(item, size, color, quantity) => { addToCart(item, size, quantity, color); setQuickView(null); setCartOpen(true); }}
        onNotify={() => openSizeFinder(quickView)}
      />}
      <SizeFinder
        open={sizeOpen}
        onClose={() => setSizeOpen(false)}
        onSelect={(size) => {
          if (!sizeTarget) return;
          setRecommendedSizes((current) => ({ ...current, [sizeTarget.id]: size }));
          const profile = readStoredJson("nova-profile", {});
          writeStoredJson("nova-profile", { ...profile, size });
        }}
      />
      <ShopTheLook open={lookOpen} onClose={() => setLookOpen(false)} onOpenCart={() => setCartOpen(true)} />
      <FilmModal open={filmOpen} onClose={() => setFilmOpen(false)} />
      <WhatsAppFloat />
      <GlobalToast toast={toast} />
    </>
  );
}

function GlobalToast({ toast }) {
  if (!toast) return null;
  return (
    <div className="nova-toast-wrapper">
      <div key={toast.id} className={`nova-toast nova-toast--${toast.type}`}>
        {toast.message}
      </div>
    </div>
  );
}

export default function App() {
  return <StoreProvider><Storefront /></StoreProvider>;
}