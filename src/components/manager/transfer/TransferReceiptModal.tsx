import React, { useRef } from 'react';
import { X, Download, Printer, Receipt, Send, User, Calendar, DollarSign } from 'lucide-react';
import { formatCurrency } from '../../../utils/format';
import { useReactToPrint } from 'react-to-print';

interface TransferRecord {
  id: string;
  type: 'agent_to_staff' | 'staff_to_staff' | 'staff_to_agent';
  fromUserId: string;
  fromUserEmail: string;
  fromUserName: string;
  fromUserRole: string;
  toUserId: string;
  toUserEmail: string;
  toUserName: string;
  toUserRole: string;
  amount: number;
  feeAmount: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
  status: string;
  referenceType: string;
}

interface TransferReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transfer: TransferRecord;
}

export default function TransferReceiptModal({ isOpen, onClose, transfer }: TransferReceiptModalProps) {
  const receiptRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: `Recu_Transfert_${transfer.id}`,
    pageStyle: `
      @page {
        size: A4;
        margin: 20mm;
      }
      @media print {
        body {
          font-family: Arial, sans-serif;
          line-height: 1.4;
        }
        .receipt-container {
          max-width: 100%;
          margin: 0 auto;
        }
      }
    `
  });

  const getTransferTypeLabel = (type: string) => {
    switch (type) {
      case 'agent_to_staff':
        return 'Transfert Agent vers Staff';
      case 'staff_to_staff':
        return 'Transfert Staff vers Staff';
      case 'staff_to_agent':
        return 'Transfert Staff vers Agent';
      default:
        return 'Transfert';
    }
  };

  const downloadReceipt = () => {
    const receiptData = {
      id: transfer.id,
      date: new Date(transfer.createdAt).toLocaleString('fr-FR'),
      type: getTransferTypeLabel(transfer.type),
      from: {
        name: transfer.fromUserName,
        email: transfer.fromUserEmail,
        role: transfer.fromUserRole
      },
      to: {
        name: transfer.toUserName,
        email: transfer.toUserEmail,
        role: transfer.toUserRole
      },
      amount: transfer.amount,
      fee: transfer.feeAmount,
      total: transfer.totalAmount,
      currency: transfer.currency,
      status: transfer.status
    };

    const dataStr = JSON.stringify(receiptData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `recu_transfert_${transfer.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Receipt className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-xl font-semibold">Reçu de transfert</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-blue-600"
                title="Imprimer"
              >
                <Printer className="w-5 h-5" />
              </button>
              <button
                onClick={downloadReceipt}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-green-600"
                title="Télécharger"
              >
                <Download className="w-5 h-5" />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div ref={receiptRef} className="receipt-container space-y-6">
            {/* En-tête du reçu */}
            <div className="text-center border-b border-gray-200 pb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Ndex36</h1>
              <h2 className="text-lg font-semibold text-gray-700">Reçu de Transfert</h2>
              <p className="text-sm text-gray-500 mt-2">
                Reçu N° {transfer.id}
              </p>
            </div>

            {/* Informations du transfert */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Send className="w-5 h-5 text-blue-600" />
                    <h3 className="font-medium text-gray-900">Expéditeur</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">{transfer.fromUserName}</span>
                    </div>
                    <p className="text-sm text-gray-600">{transfer.fromUserEmail}</p>
                    <p className="text-xs text-gray-500">{transfer.fromUserRole}</p>
                    <p className="text-xs text-gray-400">ID: {transfer.fromUserId.slice(0, 8)}</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <User className="w-5 h-5 text-green-600" />
                    <h3 className="font-medium text-gray-900">Destinataire</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">{transfer.toUserName}</span>
                    </div>
                    <p className="text-sm text-gray-600">{transfer.toUserEmail}</p>
                    <p className="text-xs text-gray-500">{transfer.toUserRole}</p>
                    <p className="text-xs text-gray-400">ID: {transfer.toUserId.slice(0, 8)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    <h3 className="font-medium text-blue-900">Détails du transfert</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-blue-700">Date:</span>
                      <span className="font-medium">
                        {new Date(transfer.createdAt).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Type:</span>
                      <span className="font-medium">{getTransferTypeLabel(transfer.type)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Statut:</span>
                      <span className={`font-medium ${
                        transfer.status === 'completed' ? 'text-green-600' :
                        transfer.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {transfer.status === 'completed' ? 'Terminé' :
                         transfer.status === 'pending' ? 'En cours' : 'Échoué'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <DollarSign className="w-5 h-5 text-green-600" />
                    <h3 className="font-medium text-green-900">Montants</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-green-700">Montant transféré:</span>
                      <span className="font-medium">{formatCurrency(transfer.amount)}</span>
                    </div>
                    {transfer.feeAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-green-700">Frais de transfert:</span>
                        <span className="font-medium">{formatCurrency(transfer.feeAmount)}</span>
                      </div>
                    )}
                    <div className="border-t border-green-200 pt-2 flex justify-between">
                      <span className="font-medium text-green-800">Total débité:</span>
                      <span className="font-bold text-green-800">{formatCurrency(transfer.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pied de page */}
            <div className="border-t border-gray-200 pt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">
                Ce reçu certifie que le transfert a été effectué avec succès.
              </p>
              <p className="text-xs text-gray-500">
                Généré le {new Date().toLocaleString('fr-FR')} - Ndex36 Paris Sportifs
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}