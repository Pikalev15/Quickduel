import { ProductHeader } from "./product-header";
import { SignalIcon } from "./icons";

export function Header({ onlineCount, simple = false }: {
  onlineCount?: number | null;
  simple?: boolean;
}) {
  return <ProductHeader current={simple ? undefined : "home"} trailing={!simple && onlineCount !== undefined ? <span className="site-online"><SignalIcon className="h-5 w-5 text-[var(--accent)]" />{onlineCount ?? "–"} ONLINE</span> : undefined} />;
}
