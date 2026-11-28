const PROJECT_ID = "b56e18d47c72ab683b10814fe9495694";
const EVM_ADDRESS = "0xB37617c578e11E5B446b456a61C2C5AB89ac47d4";
const SOLANA_ADDRESS = "4VVYN31vweBTc3APP9YGJoNPYbEnL4ihAZXYwvaphuQY";

const cryptoButton = document.querySelector("[data-pay='crypto']");
const payNote = document.querySelector("[data-pay-note]");

let modalPromise = null;
let paying = false;

function say(message) {
  if (!payNote) return;
  payNote.hidden = !message;
  payNote.textContent = message || "";
}

function cartTotal() {
  try {
    const items = JSON.parse(localStorage.getItem("puki-cart"));
    if (!Array.isArray(items)) return 0;
    return items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  } catch {
    return 0;
  }
}

function loadModal() {
  if (!modalPromise) {
    modalPromise = (async () => {
      const { createAppKit } = await import("https://esm.sh/@reown/appkit@1.8.24");
      const { EthersAdapter } = await import("https://esm.sh/@reown/appkit-adapter-ethers@1.8.24");
      const { SolanaAdapter } = await import("https://esm.sh/@reown/appkit-adapter-solana@1.8.24");
      const { mainnet, base, arbitrum, solana } = await import("https://esm.sh/@reown/appkit@1.8.24/networks");
      const origin = window.location.origin;

      const modal = createAppKit({
        adapters: [new EthersAdapter(), new SolanaAdapter()],
        networks: [mainnet, base, arbitrum, solana],
        defaultNetwork: mainnet,
        projectId: PROJECT_ID,
        metadata: {
          name: "PukiPockets",
          description: "Rashguards and swimwear, hand-made in Ecuador.",
          url: origin,
          icons: [`${origin}/images/PukiPockets-squateSpace/puki_face_square_logo.webp`],
        },
        themeMode: "light",
        themeVariables: {
          "--w3m-accent": "#1c1b19",
          "--w3m-color-mix": "#f4f0e8",
          "--w3m-border-radius-master": "1px",
        },
        features: {
          analytics: false,
          email: false,
          socials: false,
          onramp: false,
          swaps: false,
        },
      });

      modal.subscribeAccount((state) => {
        if (!paying || !state?.isConnected) return;
        paying = false;
        openSend(modal).catch((error) => {
          say(error?.message || "The wallet could not open the payment.");
        });
      });

      modal.subscribeState((state) => {
        if (state.open || !paying) return;
        window.setTimeout(() => {
          if (!modal.getAccount()?.isConnected) paying = false;
        }, 500);
      });

      return modal;
    })();
  }
  return modalPromise;
}

async function solAmount(dollars) {
  const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
  if (!response.ok) throw new Error("Could not price SOL. Pay with USDC on Base, Arbitrum, or Ethereum.");
  const data = await response.json();
  const usd = Number(data?.solana?.usd);
  if (!usd) throw new Error("Could not price SOL. Pay with USDC on Base, Arbitrum, or Ethereum.");
  return (dollars / usd).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

async function openSend(modal) {
  const total = cartTotal();
  if (total <= 0) return;
  const solanaPay = modal.getActiveChainNamespace() === "solana";
  const recipient = solanaPay ? SOLANA_ADDRESS : EVM_ADDRESS;
  const amount = solanaPay ? await solAmount(total) : String(total);
  await modal.open({
    view: "WalletSend",
    arguments: {
      amount,
      fromToken: solanaPay ? "SOL" : "USDC",
      recipient,
    },
  });
  say(solanaPay ? "Confirm the SOL payment in your wallet. It matches the cart total." : "Confirm the USDC payment in your wallet.");
}

if (cryptoButton) {
  cryptoButton.addEventListener("click", async () => {
    if (cartTotal() <= 0) return;
    cryptoButton.disabled = true;
    say("Opening your wallet…");
    try {
      const modal = await loadModal();
      const connected = modal.getAccount()?.isConnected;
      if (!connected) {
        paying = true;
        await modal.open({ view: "Connect" });
        say("Connect a wallet. The payment opens once it is connected.");
        return;
      }
      await openSend(modal);
    } catch (error) {
      paying = false;
      say(error?.message || "The wallet could not open. Refresh and try again.");
    } finally {
      cryptoButton.disabled = false;
    }
  });
}
