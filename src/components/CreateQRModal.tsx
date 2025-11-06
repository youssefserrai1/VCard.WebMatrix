import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface CreateQRModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateQRModal({ isOpen, onClose }: CreateQRModalProps) {
  const [type, setType] = useState<"vcard" | "url" | "text" | "wifi">("vcard");
  const [title, setTitle] = useState("");
  const [vcardData, setVcardData] = useState({
    firstName: "",
    lastName: "",
    company: "",
    title: "",
    phone: "",
    email: "",
    website: "",
  });
  const [urlData, setUrlData] = useState({ url: "" });
  const [textData, setTextData] = useState({ text: "" });
  const [wifiData, setWifiData] = useState({
    ssid: "",
    password: "",
    security: "WPA" as "WPA" | "WEP" | "nopass",
    hidden: false,
  });

  const createQR = useMutation(api.qrs.createQR);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast.error("Le titre est requis");
      return;
    }

    let destination;
    switch (type) {
      case "vcard":
        if (!vcardData.firstName || !vcardData.lastName) {
          toast.error("Le prénom et nom sont requis pour une vCard");
          return;
        }
        destination = { type: "vcard", ...vcardData };
        break;
      case "url":
        if (!urlData.url) {
          toast.error("L'URL est requise");
          return;
        }
        destination = { type: "url", ...urlData };
        break;
      case "text":
        if (!textData.text) {
          toast.error("Le texte est requis");
          return;
        }
        destination = { type: "text", ...textData };
        break;
      case "wifi":
        if (!wifiData.ssid) {
          toast.error("Le nom du réseau WiFi est requis");
          return;
        }
        destination = { type: "wifi", ...wifiData };
        break;
    }

    try {
      await createQR({
        type,
        title: title.trim(),
        destination,
        design: {
          foregroundColor: "#000000",
          backgroundColor: "#FFFFFF",
          style: "square",
          size: 200,
          errorCorrection: "M",
        },
        isDynamic: true,
      });

      toast.success("QR Code créé avec succès!");
      onClose();
      
      // Reset form
      setTitle("");
      setVcardData({
        firstName: "",
        lastName: "",
        company: "",
        title: "",
        phone: "",
        email: "",
        website: "",
      });
      setUrlData({ url: "" });
      setTextData({ text: "" });
      setWifiData({
        ssid: "",
        password: "",
        security: "WPA",
        hidden: false,
      });
    } catch (error) {
      toast.error("Erreur lors de la création du QR Code");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Créer un QR Code</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* QR Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Type de QR Code
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { value: "vcard", label: "vCard", icon: "👤" },
                  { value: "url", label: "URL", icon: "🔗" },
                  { value: "text", label: "Texte", icon: "📝" },
                  { value: "wifi", label: "WiFi", icon: "📶" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setType(option.value as any)}
                    className={`p-4 border-2 rounded-lg text-center transition-colors ${
                      type === option.value
                        ? "border-blue-600 bg-blue-50 text-blue-600"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="text-2xl mb-2">{option.icon}</div>
                    <div className="text-sm font-medium">{option.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Titre du QR Code *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Ma carte de visite"
                required
              />
            </div>

            {/* Type-specific fields */}
            {type === "vcard" && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Informations de Contact</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Prénom *
                    </label>
                    <input
                      type="text"
                      value={vcardData.firstName}
                      onChange={(e) => setVcardData({ ...vcardData, firstName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom *
                    </label>
                    <input
                      type="text"
                      value={vcardData.lastName}
                      onChange={(e) => setVcardData({ ...vcardData, lastName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Entreprise
                    </label>
                    <input
                      type="text"
                      value={vcardData.company}
                      onChange={(e) => setVcardData({ ...vcardData, company: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Poste
                    </label>
                    <input
                      type="text"
                      value={vcardData.title}
                      onChange={(e) => setVcardData({ ...vcardData, title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={vcardData.phone}
                      onChange={(e) => setVcardData({ ...vcardData, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={vcardData.email}
                      onChange={(e) => setVcardData({ ...vcardData, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Site Web
                    </label>
                    <input
                      type="url"
                      value={vcardData.website}
                      onChange={(e) => setVcardData({ ...vcardData, website: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com"
                    />
                  </div>
                </div>
              </div>
            )}

            {type === "url" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL de Destination *
                </label>
                <input
                  type="url"
                  value={urlData.url}
                  onChange={(e) => setUrlData({ url: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://example.com"
                  required
                />
              </div>
            )}

            {type === "text" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Texte *
                </label>
                <textarea
                  value={textData.text}
                  onChange={(e) => setTextData({ text: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="Votre texte ici..."
                  required
                />
              </div>
            )}

            {type === "wifi" && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Configuration WiFi</h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom du réseau (SSID) *
                  </label>
                  <input
                    type="text"
                    value={wifiData.ssid}
                    onChange={(e) => setWifiData({ ...wifiData, ssid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mot de passe
                  </label>
                  <input
                    type="password"
                    value={wifiData.password}
                    onChange={(e) => setWifiData({ ...wifiData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sécurité
                  </label>
                  <select
                    value={wifiData.security}
                    onChange={(e) => setWifiData({ ...wifiData, security: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Aucune</option>
                  </select>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hidden"
                    checked={wifiData.hidden}
                    onChange={(e) => setWifiData({ ...wifiData, hidden: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="hidden" className="ml-2 block text-sm text-gray-700">
                    Réseau masqué
                  </label>
                </div>
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-3 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-md font-semibold hover:shadow-lg transition-shadow"
              >
                Créer le QR Code
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
