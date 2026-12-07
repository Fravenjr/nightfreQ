import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { MixState } from '@/lib/mix';
import { renderMixToWav, downloadBlob } from '@/audio/wav';

interface Props {
  mix: MixState;
}

export default function WavExport({ mix }: Props) {
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    setRendering(true);
    setError(null);
    try {
      const blob = await renderMixToWav(mix, 600);
      downloadBlob(blob, 'nightfreq-10min.wav');
    } catch {
      setError('Rendering failed. Try again.');
    } finally {
      setRendering(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleExport}
        disabled={rendering}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-solar-500/35 bg-solar-600/10 py-3 text-sm font-medium text-solar-300 backdrop-blur-md transition-colors hover:bg-solar-600/20 disabled:opacity-60"
      >
        {rendering ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {rendering ? 'Rendering 10-min WAV…' : 'Render & Download WAV (10 min)'}
      </button>
      {error && <p className="pt-2 text-center text-xs text-red-400/80">{error}</p>}
    </div>
  );
}
