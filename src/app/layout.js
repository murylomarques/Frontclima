import "./globals.css"; 

export const metadata = {
  title: "ISP Monitor SP",
  description: "Monitoramento de Clima e Infraestrutura",
};

export default function RootLayout({ children }) {
  return (
    // O 'suppressHydrationWarning' manda o React ignorar erros causados por extensões do Chrome
    <html lang="pt-br" suppressHydrationWarning={true}>
      <body suppressHydrationWarning={true}>
        {children}
      </body>
    </html>
  );
}