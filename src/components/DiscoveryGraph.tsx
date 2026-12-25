import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Sparkles, ArrowUpRight, Layers } from 'lucide-react';
import { formatINR } from '../lib/api';

interface GraphNode {
  id: string;
  slug: string;
  name: string;
  founder: string;
  city: string;
  region: string;
  craft: string;
  accent: string;
  products: Array<{ id: string; name: string; price_inr: number }>;
}

export const DiscoveryGraph: React.FC<{ nodes: GraphNode[] }> = ({ nodes }) => {
  const regions = Array.from(new Set(nodes.map((n) => n.region || 'India')));
  const [activeRegion, setActiveRegion] = useState<string>('All');
  const [selectedBrandId, setSelectedBrandId] = useState<string>(nodes[0]?.id || '');

  const visibleNodes = activeRegion === 'All' ? nodes : nodes.filter((n) => n.region === activeRegion);
  const selected = visibleNodes.find((n) => n.id === selectedBrandId) || visibleNodes[0];

  if (nodes.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-14">
      <div className="rounded-[2.5rem] bg-[#361014] text-[#F9F2E2] overflow-hidden border border-[#F9F2E2]/12 shadow-2xl flex">
        <div aria-hidden="true" className="hidden md:block w-5 bg-oxblood-polka shrink-0" />
        <div className="flex-1 p-6 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E29D3E]">
              <Layers className="w-3.5 h-3.5" />
              Interactive Discovery Graph
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">
              Regions, Crafts, Makers & Objects
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...regions].map((reg) => (
              <button
                key={reg}
                onClick={() => setActiveRegion(reg)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                  activeRegion === reg
                    ? 'bg-[#E29D3E] text-[#141413]'
                    : 'bg-[#F7F4EE]/10 text-[#F7F4EE]/75 hover:bg-[#F7F4EE]/20'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: CONNECTED STUDIO & CRAFT NODES */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleNodes.map((node) => {
              const active = selected?.id === node.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedBrandId(node.id)}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#F7F4EE] text-[#141413] border-[#E29D3E] shadow-xl'
                      : 'bg-[#1E1E1C] text-[#F7F4EE] border-[#F7F4EE]/10 hover:border-[#F7F4EE]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#C84B31]">
                      <MapPin className="w-3 h-3" /> {node.city}
                    </span>
                    <span className={`font-mono-tech text-[10px] ${active ? 'text-[#141413]/60' : 'text-[#F7F4EE]/50'}`}>
                      {node.products.length} objects
                    </span>
                  </div>
                  <p className="font-editorial text-2xl font-semibold">{node.name}</p>
                  <p className={`text-xs mt-1 ${active ? 'text-[#141413]/70' : 'text-[#F7F4EE]/65'}`}>
                    Craft: {node.craft}
                  </p>
                  <p className={`font-mono-tech text-[10px] mt-2 ${active ? 'text-[#4E6E58]' : 'text-[#E29D3E]'}`}>
                    Maker: {node.founder}
                  </p>
                </button>
              );
            })}
          </div>

          {/* RIGHT: SELECTED NODE CONNECTIONS */}
          {selected && (
            <div className="lg:col-span-5 p-6 rounded-3xl bg-[#1E1E1C] border border-[#F7F4EE]/12 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#E29D3E] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Connected Lineage
                </span>
                <Link
                  to={`/brand/${selected.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F7F4EE] hover:text-[#E29D3E]"
                >
                  Open Studio <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-[#141413] border border-[#F7F4EE]/8 flex justify-between">
                  <span className="text-[#F7F4EE]/55">Region</span>
                  <span className="font-mono-tech">{selected.region}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#141413] border border-[#F7F4EE]/8 flex justify-between">
                  <span className="text-[#F7F4EE]/55">Craft Tradition</span>
                  <span className="font-mono-tech text-right">{selected.craft}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#141413] border border-[#F7F4EE]/8 flex justify-between">
                  <span className="text-[#F7F4EE]/55">Creator / Founder</span>
                  <span className="font-mono-tech">{selected.founder}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#F7F4EE]/50">
                  Connected Objects
                </span>
                {selected.products.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F7F4EE]/8 hover:bg-[#F7F4EE]/15 transition-colors text-xs"
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="font-mono-tech text-[#E29D3E]">{formatINR(p.price_inr)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
    </section>
  );
};
