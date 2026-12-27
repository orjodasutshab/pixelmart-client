import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, downloadCsv, formatCurrency, formatDate } from '../lib/api';
import { StatusText } from './StatusText';
import type { InvoicePayload } from '../types';

interface InvoiceModalProps {
  orderId: string | null;
  open: boolean;
  onClose: () => void;
}

export function InvoiceModal({ orderId, open, onClose }: InvoiceModalProps) {
  const [invoice, setInvoice] = useState<InvoicePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !orderId) return;
    let active = true;
    setLoading(true);
    setError('');
    setInvoice(null);
    apiRequest<InvoicePayload>(`/api/orders/${encodeURIComponent(orderId)}/invoice`)
      .then((res) => {
        if (active) setInvoice(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load invoice.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, orderId]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!invoice) return;
    downloadCsv(
      `${invoice.invoiceNumber}.csv`,
      ['Invoice', 'Order', 'Item', 'Seller', 'Format', 'Version', 'Qty', 'Unit Price', 'Line Total'],
      invoice.order.items.map((item) => [
        invoice.invoiceNumber,
        invoice.order.orderNumber,
        item.productName,
        item.sellerName,
        item.fileType,
        item.purchasedVersion,
        item.quantity,
        item.unitPrice.toFixed(2),
        item.lineTotal.toFixed(2),
      ])
    );
    toast.success(`Exported ${invoice.invoiceNumber}.csv`);
  };

  const refundRef =
    invoice?.payment?.stripeRefundId || invoice?.order.refundRequest?.refundReference || '';

  const gatewayLabel = (() => {
    if (!invoice) return '';
    const gw = invoice.order.paymentGateway || '';
    const mode = invoice.payment?.validationDetails?.mode || '';
    if (mode && mode.toLowerCase() !== gw.toLowerCase()) {
      return `${gw} · ${mode}`;
    }
    return gw;
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Order Invoice"
    >
      <div
        className="fixed inset-0 bg-[#0A0D14]/55 backdrop-blur-[2px] pm-no-print"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden bg-white border border-[#E4E6EB] rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#E4E6EB] pm-no-print bg-white shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111317]">Tax Invoice &amp; Receipt</h2>
            {invoice && (
              <p className="text-xs font-mono text-[#666E80]">{invoice.invoiceNumber}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {invoice && (
              <>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / PDF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 text-[#666E80] hover:text-[#111317] rounded-md hover:bg-[#F2F3F5]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pm-invoice-print">
          {loading ? (
            <p className="py-12 text-center text-sm text-[#666E80]">Generating invoice...</p>
          ) : error ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#991B1B]">{error}</p>
            </div>
          ) : invoice ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E4E6EB]">
                <div>
                  <p className="font-display text-xl font-bold text-[#111317] tracking-tight">
                    PixelMart
                  </p>
                  <p className="text-xs text-[#666E80] mt-0.5">{invoice.sellerEntity.name}</p>
                  <p className="text-xs text-[#666E80]">{invoice.sellerEntity.tagline}</p>
                  <p className="text-xs text-[#666E80]">{invoice.sellerEntity.supportEmail}</p>
                </div>
                <div className="sm:text-right space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#666E80]">Invoice</p>
                  <p className="font-mono text-base font-semibold text-[#111317]">{invoice.invoiceNumber}</p>
                  <div className="pt-0.5">
                    <StatusText status={invoice.order.paymentStatus} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wide text-[#666E80]">Billed To</p>
                  <p className="text-sm font-medium text-[#111317]">{invoice.order.buyerName}</p>
                  <p className="font-mono text-[#4B5262]">{invoice.order.buyerEmail}</p>
                </div>
                <dl className="space-y-1 sm:text-right">
                  <div className="flex sm:justify-end gap-2">
                    <dt className="text-[#666E80]">Order ID:</dt>
                    <dd className="font-mono text-[#111317]">{invoice.order.orderNumber}</dd>
                  </div>
                  <div className="flex sm:justify-end gap-2">
                    <dt className="text-[#666E80]">Issued:</dt>
                    <dd className="font-mono text-[#111317]">{formatDate(invoice.issuedAt)}</dd>
                  </div>
                  {invoice.paidAt && (
                    <div className="flex sm:justify-end gap-2">
                      <dt className="text-[#666E80]">Paid:</dt>
                      <dd className="font-mono text-[#111317]">{formatDate(invoice.paidAt)}</dd>
                    </div>
                  )}
                  {invoice.refundedAt && (
                    <div className="flex sm:justify-end gap-2">
                      <dt className="text-[#666E80]">Refunded:</dt>
                      <dd className="font-mono text-[#1D4ED8]">{formatDate(invoice.refundedAt)}</dd>
                    </div>
                  )}
                  <div className="flex sm:justify-end gap-2">
                    <dt className="text-[#666E80]">Gateway:</dt>
                    <dd className="text-[#111317] capitalize">{gatewayLabel || '—'}</dd>
                  </div>
                  {(invoice.payment?.transactionId || invoice.order.transactionId) && (
                    <div className="flex sm:justify-end gap-2">
                      <dt className="text-[#666E80]">Txn ID:</dt>
                      <dd className="font-mono text-[#111317] break-all">
                        {invoice.payment?.transactionId || invoice.order.transactionId}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {invoice.order.paymentStatus === 'refunded' && (
                <div className="rounded-md border border-[#BFDBFE] bg-[#EFF4FF] px-4 py-3 text-xs text-[#1E3A8A]">
                  This order has been refunded
                  {refundRef ? ` (Ref: ${refundRef})` : ''}.
                  Download access for the refunded digital assets has been revoked.
                </div>
              )}

              <div className="border border-[#E4E6EB] rounded-md overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead className="bg-[#FAFAFB] text-[#666E80] border-b border-[#E4E6EB]">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Digital Asset</th>
                      <th className="py-2.5 px-3 font-medium">Seller</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Unit</th>
                      <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E6EB]">
                    {invoice.order.items.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-3 px-3">
                          <p className="font-medium text-[#111317]">{item.productName}</p>
                          <p className="font-mono text-[11px] text-[#666E80]">
                            {item.fileType} · v{item.purchasedVersion}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-[#4B5262]">{item.sellerName}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">{item.quantity}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-[#111317]">
                          {formatCurrency(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-end">
                <dl className="w-full sm:w-72 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#666E80]">Subtotal</dt>
                    <dd className="font-mono tabular-nums text-[#111317]">
                      {formatCurrency(invoice.order.subtotal)}
                    </dd>
                  </div>
                  {invoice.order.discountAmount > 0 && (
                    <div className="flex justify-between text-[#15803D]">
                      <dt>Discount{invoice.order.couponCode ? ` (${invoice.order.couponCode})` : ''}</dt>
                      <dd className="font-mono tabular-nums">-{formatCurrency(invoice.order.discountAmount)}</dd>
                    </div>
                  )}
                  {(invoice.order.pointsDiscountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-[#15803D]">
                      <dt>
                        Reward Points{invoice.order.pointsRedeemed ? ` (${invoice.order.pointsRedeemed} pts)` : ''}
                      </dt>
                      <dd className="font-mono tabular-nums">-{formatCurrency(invoice.order.pointsDiscountAmount || 0)}</dd>
                    </div>
                  )}
                  {invoice.includeCommissionBreakdown &&
                    invoice.platformCommissionTotal !== undefined &&
                    invoice.sellerNetTotal !== undefined && (
                      <>
                        <div className="flex justify-between pt-2 border-t border-dashed border-[#E4E6EB] text-[#666E80]">
                          <dt>Platform Commission (10%)</dt>
                          <dd className="font-mono tabular-nums">{formatCurrency(invoice.platformCommissionTotal)}</dd>
                        </div>
                        <div className="flex justify-between text-[#666E80]">
                          <dt>Seller Net Share (90%)</dt>
                          <dd className="font-mono tabular-nums">{formatCurrency(invoice.sellerNetTotal)}</dd>
                        </div>
                      </>
                    )}
                  <div className="flex justify-between pt-2.5 border-t border-[#E4E6EB] text-sm font-semibold text-[#111317]">
                    <dt>Total ({invoice.payment?.currency || 'USD'})</dt>
                    <dd className="font-mono tabular-nums">{formatCurrency(invoice.order.totalAmount)}</dd>
                  </div>
                </dl>
              </div>

              <p className="pt-4 border-t border-[#E4E6EB] text-[11px] text-[#666E80]">
                Thank you for purchasing on PixelMart. This receipt is generated directly from server-verified transaction records.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
