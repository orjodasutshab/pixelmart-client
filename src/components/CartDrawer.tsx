import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatCurrency, getEffectivePrice } from '../lib/api';
import { ProductArtwork } from './ProductArtwork';

export function CartDrawer() {
  const {
    user,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
  } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const handleCheckout = () => {
    setCartOpen(false);
    if (!user) {
      navigate('/login', { state: { from: '/checkout' } });
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-[#111317]/40 transition-opacity"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full border-l border-[#E4E6EB] flex flex-col">
        <div className="h-16 px-6 border-b border-[#E4E6EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#111317]" />
            <h2 className="font-display text-base font-semibold text-[#111317]">
              Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#4B5262] hover:text-[#111317] rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display text-base font-semibold text-[#111317]">Your bag is empty</p>
              <p className="text-sm text-[#4B5262] mt-1.5">
                Explore curated UI kits, templates, and source-code packages.
              </p>
              <Link
                to="/explore"
                onClick={() => setCartOpen(false)}
                className="inline-flex mt-5 px-4 py-2 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E6EB]">
              {cart.map(({ product, quantity }) => {
                const unit = getEffectivePrice(product.price, product.discountPrice);
                return (
                  <li key={product.id} className="py-4 flex gap-4">
                    <Link
                      to={`/products/${product.id}`}
                      onClick={() => setCartOpen(false)}
                      className="w-24 shrink-0 rounded-md overflow-hidden border border-[#E4E6EB]"
                    >
                      <ProductArtwork
                        src={product.thumbnail}
                        alt={product.name}
                        category={product.categoryName}
                        fileType={product.fileType}
                      />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <Link
                        to={`/products/${product.id}`}
                        onClick={() => setCartOpen(false)}
                        className="font-display text-sm font-semibold text-[#111317] hover:text-[#1D4ED8] line-clamp-1"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-[#666E80] mt-0.5 truncate">
                        {product.categoryName} · {product.fileType}
                      </p>
                      <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#CFD4DC] rounded-md">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#111317] hover:bg-[#F2F3F5]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums text-[#111317]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#111317] hover:bg-[#F2F3F5]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-medium tabular-nums text-[#111317]">
                            {formatCurrency(unit * quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="p-1 text-[#666E80] hover:text-[#B91C1C] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E4E6EB] bg-[#FAFAFB] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#4B5262]">Subtotal</span>
              <span className="font-mono text-base font-semibold tabular-nums text-[#111317]">
                {formatCurrency(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#666E80]">
              Coupon discounts and instant private download links are confirmed at checkout.
            </p>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors"
            >
              {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
