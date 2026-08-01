import React, { useState } from 'react';
import {
  X, User, MapPin, Clock, ShieldCheck, Check, Phone, LogOut, LogIn, CheckCircle2, Package, Trash2
} from 'lucide-react';
import { UserProfile, Booking, SavedAddress } from '../types';
import { WhatsAppButton } from './WhatsAppButton';

interface UserProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  bookings: Booking[];
  isAuthenticated?: boolean;
  initialTab?: 'bookings' | 'addresses' | 'payments';
  onAddAddress?: (address: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress?: (addressId: string) => void;
  onOpenLoginModal?: () => void;
  onLogout?: () => void;
}

export const UserProfileDrawer: React.FC<UserProfileDrawerProps> = ({
  isOpen,
  onClose,
  user,
  bookings,
  isAuthenticated = false,
  initialTab = 'bookings',
  onDeleteAddress,
  onOpenLoginModal,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'addresses'>(
    initialTab === 'addresses' ? 'addresses' : 'bookings'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200 font-sans">
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-100 overflow-y-auto">

        {/* Clean Header */}
        <div className="bg-slate-900 text-white p-6 relative shrink-0 border-b border-slate-800">
          <button
            onClick={onClose}
            type="button"
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-between gap-3 pr-8">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-orange-500/15 text-orange-400 border border-orange-500/30 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-orange-400" />
              </div>

              <div>
                <h2 className="text-base font-bold text-white tracking-tight">
                  {isAuthenticated ? (user.name || 'Account Holder') : 'Guest Account'}
                </h2>
                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{isAuthenticated ? user.phone : 'Not signed in'}</span>
                </p>
              </div>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  if (onLogout) onLogout();
                }}
                className="px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>

          {/* Clean Navigation Tabs */}
          <div className="flex gap-2 mt-5 border-b border-slate-800/80 pb-1">
            <button
              onClick={() => setActiveTab('bookings')}
              type="button"
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'bookings'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Bookings ({isAuthenticated ? bookings.length : 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('addresses')}
              type="button"
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'addresses'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Saved Addresses ({isAuthenticated ? user.addresses.length : 0})</span>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="p-6 flex-1 space-y-4 bg-slate-50/50">

          {/* BOOKINGS TAB */}
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Your Service Bookings
                </h3>
                {isAuthenticated && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Live Status Sync
                  </span>
                )}
              </div>

              {/* IF NOT AUTHENTICATED */}
              {!isAuthenticated ? (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-4 shadow-2xs">
                  <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      Sign In to View Your Bookings
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                      Please log in to view active service bookings, technician details, and track dispatch status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenLoginModal) onOpenLoginModal();
                    }}
                    className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Log In with Mobile Number
                  </button>
                </div>
              ) : bookings.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs font-semibold space-y-2">
                  <Package className="w-8 h-8 mx-auto text-slate-300" />
                  <p>No active or past bookings found for your account.</p>
                </div>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                          #{b.id}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm mt-0.5">{b.serviceTitle}</h4>
                      </div>
                      <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                        b.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}>
                        {b.status === 'en_route' ? 'En Route' : b.status}
                      </span>
                    </div>

                    {b.issueDescription && (
                      <p className="text-xs text-slate-600 line-clamp-2 font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {b.issueDescription}
                      </p>
                    )}

                    <div className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="truncate">{b.address}</span>
                    </div>

                    {b.technician && (
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-black shadow-xs shrink-0">
                              {b.technician.name.charAt(0)}
                            </div>
                            <div>
                              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                                <span>{b.technician.name}</span>
                                <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-md uppercase">
                                  Pro
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 font-medium block">
                                📞 {b.technician.phone} • {b.technician.title}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-black text-slate-900 block font-mono">
                              ₹{b.priceBreakdown?.total || 199}
                            </span>
                          </div>
                        </div>

                        {/* Direct Action Buttons: Call & WhatsApp */}
                        <div className="flex items-center gap-2 pt-1">
                          <a
                            href={`tel:${b.technician.phone}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-orange-50 hover:bg-orange-100 text-orange-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>

                          <WhatsAppButton
                            phone={b.technician.phone}
                            message={`Hello ${b.technician.name}, I am reaching out regarding my Provio service booking #${b.id}.`}
                            variant="compact"
                            label="WhatsApp"
                            className="flex-1"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Saved Locations
              </h3>

              {!isAuthenticated ? (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
                  <p className="text-xs text-slate-600 font-medium">
                    Log in to view and save your default home locations.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenLoginModal) onOpenLoginModal();
                    }}
                    className="px-4 py-2 bg-orange-500 text-white font-extrabold text-xs rounded-xl shadow-xs"
                  >
                    Log In
                  </button>
                </div>
              ) : user.addresses.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs font-semibold space-y-2">
                  <MapPin className="w-8 h-8 mx-auto text-slate-300" />
                  <p>No saved addresses found for your account.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {user.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
                          <MapPin className="w-4 h-4 text-orange-500" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">{addr.label}</span>
                          <span className="text-xs text-slate-500 font-medium">{addr.street}, {addr.city}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                            Default
                          </span>
                        )}
                        {onDeleteAddress && (
                          <button
                            type="button"
                            onClick={() => onDeleteAddress(addr.id)}
                            title="Delete Address"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Drawer Footer with Log Out */}
        {isAuthenticated && (
          <div className="p-4 bg-white border-t border-slate-100 mt-auto">
            <button
              type="button"
              onClick={() => {
                if (onLogout) onLogout();
              }}
              className="w-full py-2.5 bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out of Account</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

