import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, query, orderBy } from 'firebase/firestore';
import { Product, Order, Settings, Category, CartItem, Side, ProductSize } from '../types';
import { Plus, Minus, ShoppingBag, X, MessageCircle, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const translations = {
  pt: {
    cartTitle: 'Seu Carrinho',
    emptyCart: 'Seu carrinho está vazio',
    total: 'Total',
    next: 'Próximo: Seus Dados',
    back: 'Voltar',
    finish: 'Finalizar Pedido',
    fullName: 'Nome Completo',
    phone: 'Telefone',
    email: 'E-mail',
    birthday: 'Aniversário (Dia/Mês)',
    birthdayPlaceholder: 'DD/MM',
    street: 'Rua/Avenida',
    number: 'Nº/Apto',
    zipCode: 'CEP',
    city: 'Cidade',
    observation: 'Observação',
    orderDetails: 'Detalhes do seu Pedido',
    customCakeTitle: 'Opções de Personalização',
    chooseModel: 'Escolha o Modelo',
    chooseSize: 'Escolha o Tamanho',
    chooseDough: 'Escolha a Massa',
    chooseFillings: 'Escolha os Recheios',
    chooseFrosting: 'Escolha a Cobertura',
    chooseSides: 'Escolha os Acompanhamentos',
    excludeIngredients: 'Excluir Ingredientes',
    limitReached: 'Limite atingido',
    addToCart: 'Adicionar ao Carrinho',
    whatsappOrder: 'Pedido',
    whatsappData: 'Dados do Cliente',
    whatsappItems: 'Itens do Pedido',
    whatsappTotal: 'Total do Pedido',
    whatsappDate: 'Data',
    whatsappAt: 'às',
    pickupDate: 'Data de Entrega/Retirada',
    pickupDatePlaceholder: 'DD/MM/AAAA',
    consultMessage: 'Existem itens no pedido com valores a consultar. Aguarde a confirmação pelo WhatsApp.'
  },
  en: {
    cartTitle: 'Your Cart',
    emptyCart: 'Your cart is empty',
    total: 'Total',
    next: 'Next: Your Details',
    back: 'Back',
    finish: 'Finish Order',
    fullName: 'Full Name',
    phone: 'Phone',
    email: 'E-mail',
    birthday: 'Birthday (Month/Day)',
    birthdayPlaceholder: 'MM/DD',
    street: 'Street/Avenue',
    number: 'No./Apt',
    zipCode: 'Zip Code',
    city: 'City',
    observation: 'Observation',
    orderDetails: 'Order Details',
    customCakeTitle: 'Customize your Order',
    chooseModel: 'Choose Model',
    chooseSize: 'Choose Size',
    chooseDough: 'Choose Dough',
    chooseFillings: 'Choose Fillings',
    chooseFrosting: 'Choose Frosting',
    chooseSides: 'Choose Sides',
    excludeIngredients: 'Exclude Ingredients',
    limitReached: 'Limit reached',
    addToCart: 'Add to Cart',
    whatsappOrder: 'Order',
    whatsappData: 'Customer Data',
    whatsappItems: 'Order Items',
    whatsappTotal: 'Order Total',
    whatsappDate: 'Date',
    whatsappAt: 'at',
    pickupDate: 'Pickup/Delivery Date',
    pickupDatePlaceholder: 'MM/DD/YYYY',
    consultMessage: 'There are items with values to be consulted. Please wait for confirmation via WhatsApp.'
  }
};

export default function Menu({ settings }: { settings: Settings }) {
  const t = translations['en'];
  const currencySymbol = '$';
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sides, setSides] = useState<Side[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [selectedProductForCustom, setSelectedProductForCustom] = useState<Product | null>(null);
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<Product | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDietsModalOpen, setIsDietsModalOpen] = useState(false);
  const [checkoutMethod, setCheckoutMethod] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [mealSelections, setMealSelections] = useState<{
    removals: string[];
    sides: Side[];
  }>({
    removals: [],
    sides: []
  });
  const [sideQuantities, setSideQuantities] = useState<Record<string, number>>({});
  const [checkoutStep, setCheckoutStep] = useState<'summary' | 'form'>('summary');
  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    endereco: '',
    street: '',
    number: '',
    zipCode: '',
    city: '',
    aniversario: '',
    observacao: '',
    email: ''
  });

  const [activeScreen, setActiveScreen] = useState<'intro' | 'selector' | 'menu'>(() => {
    if (settings.introEnabled !== false) return 'intro';
    if (settings.selectorEnabled !== false) return 'selector';
    return 'menu';
  });
  const [selectedCatalog, setSelectedCatalog] = useState<'catalog1' | 'catalog2' | null>(null);

  useEffect(() => {
    if (settings) {
      if (settings.introEnabled === false && activeScreen === 'intro') {
        if (settings.selectorEnabled !== false) {
          setActiveScreen('selector');
        } else {
          setActiveScreen('menu');
        }
      } else if (settings.introEnabled === false && settings.selectorEnabled === false && activeScreen !== 'menu') {
        setActiveScreen('menu');
      }
    }
  }, [settings]);

  useEffect(() => {
    console.log('Menu: Inicilizando listeners...');
    setLoading(true);
    
    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      console.log('Menu: Produtos carregados:', fetchedProducts.length);
      setProducts(fetchedProducts);
      setLoading(false);
    }, (error) => {
      console.error('Menu: Erro ao carregar produtos:', error);
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      const fetchedCategories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      console.log('Menu: Categorias carregadas:', fetchedCategories.length);
      setCategories(fetchedCategories);
    }, (error) => {
      console.error('Menu: Erro ao carregar categorias:', error);
    });

    const unsubSides = onSnapshot(collection(db, 'acompanhamentos'), (snapshot) => {
      const fetchedSides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Side));
      setSides(fetchedSides);
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSides();
    };
  }, []);

  const addToCart = (product: Product) => {
    const hasSizesOpt = !!(product.hasSizes && product.sizes && product.sizes.length > 0);
    const hasExclusionsOpt = !!(product.isMeal && product.ingredients && product.ingredients.split(',').map(i => i.trim()).filter(Boolean).length > 0);
    const hasSidesOpt = !!(product.isMeal && product.allowedSides && product.allowedSides.filter(id => sides.some(s => s.id === id)).length > 0);
    
    const requiresCustomization = hasSizesOpt || hasExclusionsOpt || hasSidesOpt;

    if (requiresCustomization) {
      setSelectedProductForCustom(product);
      setMealSelections({
        removals: []
      });
      setSideQuantities({});
      if (product.hasSizes && product.sizes && product.sizes.length > 0) {
        setSelectedSize(product.sizes[0]);
      } else {
        setSelectedSize(null);
      }
      setIsCustomModalOpen(true);
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id && !item.mealOptions && !item.selectedSize);
      if (existing) {
        return prev.map(item => item === existing ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: Math.random().toString(36).substr(2, 9), productId: product.id, quantity: 1 }];
    });
  };

  const addMealToCart = () => {
    if (!selectedProductForCustom) return;
    
    const selectedSides: Side[] = [];
    Object.entries(sideQuantities).forEach(([id, qty]) => {
      const side = sides.find(s => s.id === id);
      if (side) {
        for (let i = 0; i < (qty as number); i++) {
          selectedSides.push(side);
        }
      }
    });

    const newMealOptions = selectedProductForCustom.isMeal ? {
      removals: mealSelections.removals,
      sides: selectedSides
    } : undefined;

    setCart(prev => {
      const existing = prev.find(item => 
        item.productId === selectedProductForCustom.id && 
        ((!item.selectedSize && !selectedSize) || (item.selectedSize?.id === selectedSize?.id)) &&
        (!newMealOptions || (
          JSON.stringify([...(item.mealOptions?.removals || [])].sort()) === JSON.stringify([...newMealOptions.removals].sort()) &&
          JSON.stringify([...(item.mealOptions?.sides || [])].map(s => s.id).sort()) === JSON.stringify([...newMealOptions.sides].map(s => s.id).sort())
        ))
      );

      if (existing) {
        return prev.map(item => item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item);
      }

      return [
        ...prev, 
        { 
          id: Math.random().toString(36).substr(2, 9), 
          productId: selectedProductForCustom.id, 
          quantity: 1,
          mealOptions: newMealOptions,
          selectedSize: selectedSize || undefined
        }
      ];
    });

    setIsCustomModalOpen(false);
    setSelectedProductForCustom(null);
    setSelectedSize(null);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === cartItemId);
      if (existing && existing.quantity > 1) {
        return prev.map(item => item.id === cartItemId ? { ...item, quantity: item.quantity - 1 } : item);
      }
      return prev.filter(item => item.id !== cartItemId);
    });
  };

  const cartItemsCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce((total, item) => {
    const product = products.find(p => p.id === item.productId);
    const basePrice = item.selectedSize ? item.selectedSize.price : ((product?.price && product.price > 0) ? product.price : (product?.oldPrice || 0));
    let itemPrice = basePrice;
    if (item.mealOptions?.sides) {
      itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
    }
    return total + itemPrice * item.quantity;
  }, 0);

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const hasConsultItems = cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult');
    
    const orderItems = cart.map(item => {
      const product = products.find(p => p.id === item.productId)!;
      const basePrice = item.selectedSize ? item.selectedSize.price : ((product.price && product.price > 0) ? product.price : (product.oldPrice || 0));
      let itemPrice = basePrice;
      if (item.mealOptions?.sides) {
        itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
      }

      const cleanedMealOptions = item.mealOptions ? {
        removals: item.mealOptions.removals || [],
        sides: (item.mealOptions.sides || []).map(side => ({
          id: side.id,
          name: side.name,
          price: side.price,
          type: side.type || 'side'
        }))
      } : null;

      return {
        title: item.selectedSize ? `${product.title} (${item.selectedSize.name})` : product.title,
        quantity: item.quantity,
        price: itemPrice,
        priceType: product.priceType || 'fixed',
        mealOptions: cleanedMealOptions,
        selectedSize: item.selectedSize || null
      };
    });

    const orderData: Omit<Order, 'id'> = {
      customerName: formData.nome,
      phone: formData.telefone,
      address: `${formData.street}, ${formData.number || 'S/N'} - ${formData.city} (${formData.zipCode})`,
      street: formData.street,
      number: formData.number || '',
      zipCode: formData.zipCode,
      city: formData.city,
      birthday: formData.aniversario || '',
      observation: formData.observacao || '',
      email: formData.email || '',
      items: orderItems,
      total: cartTotal,
      createdAt: serverTimestamp(),
      orderLanguage: settings.language || 'pt'
    };

    try {
      console.log('Finalizando pedido...', orderData);
      await addDoc(collection(db, 'pedidos'), orderData);
      
      const now = new Date();
      const timeStr = now.toLocaleTimeString(settings.language === 'en' ? 'en-US' : 'pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toLocaleDateString(settings.language === 'en' ? 'en-US' : 'pt-BR', { timeZone: 'America/Sao_Paulo' });

      let message = `*${t.whatsappOrder} - ${settings.brandName || settings.slug}*\n`;
      message += `*${t.whatsappDate}:* ${dateStr} ${t.whatsappAt} ${timeStr}\n\n`;
      
      message += `*--- ${t.whatsappData} ---*\n`;
      message += `*${t.fullName}:* ${formData.nome}\n`;
      message += `*${t.phone}:* ${formData.telefone}\n`;
      message += `*${t.email}:* ${formData.email}\n`;
      message += `*${t.birthday}:* ${formData.aniversario}\n`;
      message += `*${t.street}:* ${formData.street}\n`;
      message += `*${t.number}:* ${formData.number || '-'}\n`;
      message += `*${t.zipCode}:* ${formData.zipCode}\n`;
      message += `*${t.city}:* ${formData.city}\n`;
      message += `*${t.observation}:* ${formData.observacao || '-'}\n\n`;

      message += `*--- ${t.whatsappItems} ---*\n`;
      orderItems.forEach(item => {
        if (item.priceType === 'consult') {
          message += `• ${item.quantity}x ${item.title} - (Value to Consult)\n`;
        } else {
          message += `• ${item.quantity}x ${item.title} - ${currencySymbol}${(item.price * item.quantity).toFixed(2)}\n`;
        }
        if (item.mealOptions) {
          if (item.mealOptions.removals.length > 0) {
            message += `  (Excluding: ${item.mealOptions.removals.join(', ')})\n`;
          }
          if (item.mealOptions.sides.length > 0) {
            const normalSidesArr = item.mealOptions.sides.filter(s => s.type !== 'swap');
            const swapSidesArr = item.mealOptions.sides.filter(s => s.type === 'swap');
            
            if (normalSidesArr.length > 0) {
              const grouped = normalSidesArr.reduce((acc: Record<string, number>, s) => { acc[s.name] = (acc[s.name] || 0) + 1; return acc; }, {});
              const str = Object.entries(grouped).map(([name, qty]) => `${name}${Number(qty) > 1 ? ` (${qty}x)` : ''}`).join(', ');
              message += `  (Sides: ${str})\n`;
            }
            if (swapSidesArr.length > 0) {
              const grouped = swapSidesArr.reduce((acc: Record<string, number>, s) => { acc[s.name] = (acc[s.name] || 0) + 1; return acc; }, {});
              const str = Object.entries(grouped).map(([name, qty]) => `${name}${Number(qty) > 1 ? ` (${qty}x)` : ''}`).join(', ');
              message += `  (Swaps: ${str})\n`;
            }
          }
        }
      });

      message += `\n*${t.whatsappTotal}:* ${currencySymbol}${cartTotal.toFixed(2)}\n`;
      
      if (hasConsultItems) {
        message += `\n⚠️ *${t.consultMessage}*\n`;
      }
      
      message += `\n${settings.whatsappClosingMessage || (settings.language === 'en' ? 'Thank you for your order, we will contact you shortly for confirmation!' : 'Obrigada pelo pedido, aguarde que entraremos em contato para confirmação!')}`;

      const encodedMessage = encodeURIComponent(message);
      const countryCode = settings.whatsappCountryCode?.replace(/\D/g, '') || '55';
      let whatsappNumber = settings.whatsappNumber?.replace(/\D/g, '') || '';
      
      // Remove country code from number if it's already there to avoid doubling (e.g. 5555...)
      if (whatsappNumber.startsWith(countryCode)) {
        whatsappNumber = whatsappNumber.slice(countryCode.length);
      }
      
      if (!whatsappNumber) {
        alert(settings.language === 'en' 
          ? 'Error: Representative contact number is not properly configured in the administration panel.' 
          : 'Erro: Número para contato não configurado corretamente no painel administrativo.'
        );
        return;
      }

      let sendUrl = '';
      if (checkoutMethod === 'sms') {
        const smsNumber = `${countryCode}${whatsappNumber}`;
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        sendUrl = `sms:${smsNumber}${isIOS ? '&' : '?'}body=${encodedMessage}`;
      } else {
        sendUrl = `https://wa.me/${countryCode}${whatsappNumber}?text=${encodedMessage}`;
      }
      console.log('Redirecionando para:', sendUrl);
      
      // Clear cart and form before redirecting
      setCart([]);
      setIsModalOpen(false);
      setFormData({ 
        nome: '', 
        telefone: '', 
        endereco: '', 
        street: '',
        number: '',
        zipCode: '',
        city: '',
        aniversario: '', 
        observacao: '', 
        email: '' 
      });

      // Try window.open first, then fallback to location.href
      try {
        const win = window.open(sendUrl, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
          window.location.href = sendUrl;
        }
      } catch (e) {
        window.location.href = sendUrl;
      }
    } catch (error) {
      console.error("Erro ao salvar pedido:", error);
      alert('Erro ao finalizar pedido. Por favor, tente novamente.');
    }
  };

  if (loading) return null;

  if (activeScreen === 'intro') {
    return (
      <div className="flex-grow flex flex-col items-center justify-center min-h-screen p-4 select-none">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="glass max-w-md w-full rounded-3xl p-8 border border-white/20 shadow-2xl flex flex-col items-center text-center space-y-8"
        >
          {/* Logo Frame */}
          <div className="relative mt-4">
            <div 
              className="w-32 h-32 rounded-full p-1 flex items-center justify-center overflow-hidden border-2"
              style={{ borderColor: settings.primaryColor }}
            >
              <img 
                src={settings.logo} 
                alt="Logo" 
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Texts Section */}
          <div className="space-y-4">
            <h1 className="text-3xl font-serif text-black font-extrabold italic tracking-tight">
              {settings.introTitle || 'Dendê Foods'}
            </h1>
            
            <div className="flex items-center justify-center gap-4 py-2">
              <div className="h-[1px] w-12 bg-black/20" />
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: settings.primaryColor }} />
              <div className="h-[1px] w-12 bg-black/20" />
            </div>

            <p className="text-xl font-serif italic text-black/80 font-medium">
              {settings.introSubtitle || 'From sacred nature to your plate'}
            </p>
            
            <p className="text-sm font-medium opacity-70 italic max-w-xs mx-auto">
              {settings.introDescription || 'Nourish your body, mind, and soul.'}
            </p>
          </div>

          {/* CTA Button */}
          <div className="w-full pt-4 space-y-4">
            <button
              onClick={() => {
                if (settings.selectorEnabled !== false) {
                  setActiveScreen('selector');
                } else {
                  setActiveScreen('menu');
                }
              }}
              className="w-full py-4 px-6 rounded-full font-bold text-sm tracking-widest uppercase text-white shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {settings.introButtonText || 'INICIAR MINHA JORNADA'}
            </button>
            
            <p className="text-[10px] font-mono font-bold tracking-widest opacity-60 uppercase text-black">
              {settings.introBottomText || '100% ARTESANAL & AFRO-BRASILEIRO'}
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  if (activeScreen === 'selector') {
    return (
      <div className="flex-grow flex flex-col items-center justify-center min-h-screen p-4 select-none">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          className="w-full max-w-md flex flex-col items-center space-y-4 sm:space-y-6 py-2 sm:py-6"
        >
          {/* Circular Header Logo */}
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white p-1 shadow-lg border-2 border-white flex items-center justify-center overflow-hidden flex-shrink-0">
            <img 
              src={settings.logo} 
              alt="Logo" 
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="text-center space-y-1">
            <h2 className="text-2xl font-serif font-black tracking-tight" style={{ color: settings.textColor || '#000000' }}>
              {settings.selectorTitle || settings.brandName || 'Dendê Foods'}
            </h2>
            <p className="text-xs font-bold tracking-wide uppercase opacity-60" style={{ color: settings.textColor || '#333333' }}>
              {settings.selectorSubtitle || 'Escolha sua experiência'}
            </p>
          </div>

          {/* Cards Grid - Lado a Lado na vertical e horizontal */}
          <div className="grid grid-cols-2 gap-3.5 w-full">
            {/* Card 1 */}
            {settings.catalog1Active !== false && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedCatalog('catalog1');
                  setActiveScreen('menu');
                }}
                className="glass rounded-2xl p-2.5 flex flex-col items-center cursor-pointer text-center group border border-white/20 shadow-md justify-between"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-white/50 shadow-inner">
                  <img 
                    src={settings.catalog1Image || 'https://i.ibb.co/X0vYy7L/cakes.png'} 
                    alt="Catalog 1" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="mt-2.5 space-y-1 w-full flex-grow flex flex-col justify-start">
                  <h3 className="text-xs sm:text-sm font-serif font-black uppercase tracking-wide text-black transition-colors leading-tight">
                    {settings.catalog1Title || 'Acarajé & Pratos'}
                  </h3>
                  {settings.catalog1Desc && (
                    <p className="text-[10px] text-black/75 font-semibold leading-tight px-1 block line-clamp-2">
                      {settings.catalog1Desc}
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {/* Card 2 */}
            {settings.catalog2Active !== false && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedCatalog('catalog2');
                  setActiveScreen('menu');
                }}
                className="glass rounded-2xl p-2.5 flex flex-col items-center cursor-pointer text-center group border border-white/20 shadow-md justify-between"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-white/50 shadow-inner">
                  <img 
                    src={settings.catalog2Image || 'https://i.ibb.co/X0vYy7L/cakes.png'} 
                    alt="Catalog 2" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="mt-2.5 space-y-1 w-full flex-grow flex flex-col justify-start">
                  <h3 className="text-xs sm:text-sm font-serif font-black uppercase tracking-wide text-black transition-colors leading-tight">
                    {settings.catalog2Title || 'Bebidas & Sobremesas'}
                  </h3>
                  {settings.catalog2Desc && (
                    <p className="text-[10px] text-black/75 font-semibold leading-tight px-1 block line-clamp-2">
                      {settings.catalog2Desc}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </div>

          {/* Personalized Diets Button - Styled as a pill button like image 3 but narrow & responsive */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsDietsModalOpen(true)}
            className="w-full max-w-[220px] py-2 px-5 mt-1 sm:mt-2 rounded-full font-serif font-black text-[11px] tracking-wider uppercase text-white shadow-md border border-white/20 transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 focus:outline-none flex-shrink-0"
            style={{ backgroundColor: settings.primaryColor }}
          >
            Personalized Diets
          </motion.button>
        </motion.div>
      </div>
    );
  }

  const filteredCategories = categories.filter(category => 
    !selectedCatalog || 
    !category.catalog || 
    category.catalog === 'both' || 
    category.catalog === selectedCatalog
  );

  return (
    <div className="flex-grow flex flex-col items-center p-4 pb-32">
      {settings.selectorEnabled !== false && (
        <button
          onClick={() => {
            setSelectedCatalog(null);
            setActiveScreen('selector');
          }}
          className="mt-4 mb-2 px-4 py-2 bg-white/50 backdrop-blur-md hover:bg-white/80 text-black text-xs font-bold rounded-full transition-transform active:scale-95 flex items-center gap-1 shadow-sm border border-white/20 cursor-pointer"
        >
          ← Voltar para os Catálogos
        </button>
      )}

      <div className="mt-8 mb-4 relative">
        <div className="w-40 h-40 rounded-full bg-white p-1 shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white">
          <img 
            src={settings.logo} 
            alt="Logo" 
            className="w-full h-full object-cover rounded-full"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      <h1 className="text-4xl font-serif font-bold mb-2 text-center tracking-tight" style={{ color: settings.primaryColor }}>
        {settings.brandName || 'Easy Plate Menu'}
      </h1>
      <p className="font-medium mb-12 text-center whitespace-pre-wrap" style={{ color: settings.textColor || '#3f2b1b' }}>
        {selectedCatalog === 'catalog1'
          ? (settings.catalog1Slogan || settings.catalog1Desc || settings.slogan)
          : selectedCatalog === 'catalog2'
            ? (settings.catalog2Slogan || settings.catalog2Desc || settings.slogan)
            : (settings.slogan || 'O sabor que você merece, a um clique de distância.')
        }
      </p>

      {selectedCatalog && (
        <div className="mb-6 px-4 py-1.5 rounded-full bg-black/5 text-xs font-bold tracking-wider uppercase opacity-75">
          {selectedCatalog === 'catalog1' ? (settings.catalog1Title || 'Acarajé & Pratos') : (settings.catalog2Title || 'Bebidas & Sobremesas')}
        </div>
      )}

      <div className="w-full max-w-2xl space-y-12">
        {filteredCategories.length > 0 ? (
          filteredCategories.map((category) => {
            const categoryProducts = products.filter(p => p.categoryId === category.id && p.isActive !== false);
            if (categoryProducts.length === 0) return null;

            return (
              <div key={category.id} className="space-y-6">
                <div className="border-b border-white/20 pb-2">
                  <h2 className="text-2xl font-serif font-bold italic" style={{ color: settings.primaryColor }}>
                    {category.title}
                  </h2>
                </div>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className="glass rounded-2xl p-4 flex gap-4 items-center"
                    >
                      <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-white/50">
                        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-grow text-black">
                        <h3 className="text-xl font-serif font-bold mb-1 text-black">{product.title}</h3>
                        <p className="text-sm line-clamp-2 mb-2 text-black">{product.description}</p>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProductForDetails(product);
                            setIsDetailsModalOpen(true);
                          }}
                          className="text-[10px] font-sans font-black tracking-widest text-[#3f2b1b]/70 hover:text-black transition-colors uppercase underline underline-offset-4 cursor-pointer text-left block mb-2 focus:outline-none"
                        >
                          {settings.language === 'en' ? 'View Details' : 'Ver Detalhes'}
                        </button>

                        <div className="flex flex-col items-start">
                          {product.hasSizes && product.sizes && product.sizes.length > 0 ? (
                            <>
                              <span className="text-[10px] uppercase tracking-wider opacity-50 font-bold mb-0.5">Multiple options available</span>
                              <p className="text-lg font-bold" style={{ color: settings.primaryColor }}>
                                From {currencySymbol}{Math.min(...product.sizes.map(s => s.price)).toFixed(2)}
                              </p>
                            </>
                          ) : (
                            <>
                              {product.price > 0 && product.oldPrice && product.oldPrice > 0 && (
                                <span className="text-xs line-through opacity-40">
                                  {currencySymbol}{product.oldPrice.toFixed(2)}
                                </span>
                              )}
                              <p className="text-lg font-bold" style={{ color: settings.primaryColor }}>
                                {currencySymbol}{(product.price > 0 ? product.price : (product.oldPrice || 0)).toFixed(2)}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        {cart.filter(item => item.productId === product.id).length > 0 && (
                          <div className="flex flex-col items-center gap-2">
                            <button 
                              onClick={() => addToCart(product)}
                              className="p-2 rounded-full text-white shadow-lg"
                              style={{ backgroundColor: settings.primaryColor }}
                            >
                              <Plus size={20} />
                            </button>
                            <span className="font-bold">
                              {cart.filter(item => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0)}
                            </span>
                            {!product.isCustomCake && (
                              <button 
                                onClick={() => {
                                  const item = cart.find(i => i.productId === product.id);
                                  if (item) removeFromCart(item.id);
                                }}
                                className="p-2 rounded-full bg-white shadow-md border border-gray-200"
                                style={{ color: '#000000' }}
                              >
                                <Minus size={20} style={{ color: '#000000' }} />
                              </button>
                            )}
                          </div>
                        )}
                        {cart.filter(item => item.productId === product.id).length === 0 && (
                          <button 
                            onClick={() => addToCart(product)}
                            className="p-3 rounded-full text-white shadow-lg"
                            style={{ backgroundColor: settings.primaryColor }}
                          >
                            <Plus size={24} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center p-12 opacity-60 glass rounded-2xl">
            Nenhum produto encontrado.
          </div>
        )}
      </div>

      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-6 left-4 right-4 max-w-2xl mx-auto z-40"
          >
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full h-16 rounded-2xl shadow-2xl flex items-center justify-between px-6 text-white font-bold text-lg transition-transform active:scale-95"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={24} />
                <span>View Order</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white/20 px-2 py-1 rounded-lg text-sm">{cartItemsCount} {cartItemsCount === 1 ? 'item' : 'items'}</span>
                <span>{currencySymbol}{cartTotal.toFixed(2)}</span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsModalOpen(false);
                setCheckoutStep('summary');
              }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-[#ece6db] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] force-dark-headings"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>
                  {checkoutStep === 'summary' ? t.cartTitle : t.finish}
                </h2>
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setCheckoutStep('summary');
                  }} 
                  className="p-2 hover:bg-gray-100 rounded-full"
                  style={{ color: '#000000' }}
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                {checkoutStep === 'summary' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {cart.map((item) => {
                        const product = products.find(p => p.id === item.productId);
                        if (!product) return null;
                        return (
                          <div key={item.id} className="flex items-center gap-4 bg-white/40 p-3 rounded-2xl border border-white/20">
                            <img src={product.image} alt={product.title} className="w-12 h-12 rounded-lg object-cover" />
                            <div className="flex-grow">
                              <h4 className="font-bold text-sm" style={{ color: '#000000' }}>{product.title}</h4>
                              
                              {item.selectedSize && (
                                <span className="inline-block bg-[#ffedd5] text-[#7c2d12] text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-md leading-none mt-1 border border-[#fed7aa]">
                                  {settings.language === 'en' ? 'Size' : 'Tamanho'}: {item.selectedSize.name}
                                </span>
                              )}

                              {item.mealOptions && (
                                <div className="text-[10px] leading-tight mt-1" style={{ color: 'rgba(0, 0, 0, 0.6)' }}>
                                  {item.mealOptions.removals.length > 0 && `Exclude: ${item.mealOptions.removals.join(', ')}`}
                                  {item.mealOptions.removals.length > 0 && item.mealOptions.sides.length > 0 && ' • '}
                                  {item.mealOptions.sides.length > 0 && (() => {
                                    const normalSidesArr = item.mealOptions.sides.filter(s => s.type !== 'swap');
                                    const swapSidesArr = item.mealOptions.sides.filter(s => s.type === 'swap');
                                    
                                    const formatter = (arr: any[]) => Object.entries(arr.reduce((acc: Record<string, number>, s) => { 
                                      acc[s.name] = (acc[s.name] || 0) + 1; 
                                      return acc; 
                                    }, {})).map(([name, qty]) => `${name}${Number(qty) > 1 ? ` (${qty}x)` : ''}`).join(', ');

                                    const listParts = [];
                                    if (normalSidesArr.length > 0) {
                                      listParts.push(`Sides: ${formatter(normalSidesArr)}`);
                                    }
                                    if (swapSidesArr.length > 0) {
                                      listParts.push(`Swaps: ${formatter(swapSidesArr)}`);
                                    }
                                    return listParts.join(' • ');
                                  })()}
                                </div>
                              )}
                              <div className="flex flex-col items-end mt-1">
                                {item.selectedSize ? (
                                  <>
                                    {item.selectedSize.oldPrice && item.selectedSize.oldPrice > 0 && (
                                      <span className="text-[10px] line-through opacity-40">
                                        {currencySymbol}{item.selectedSize.oldPrice.toFixed(2)}
                                      </span>
                                    )}
                                    <p className="text-xs font-bold" style={{ color: settings.primaryColor || '#865d39' }}>
                                      {currencySymbol}{((item.selectedSize.price + (item.mealOptions?.sides.reduce((sum, s) => sum + s.price, 0) || 0)) * item.quantity).toFixed(2)}
                                    </p>
                                  </>
                                ) : (
                                  <>
                                    {product.price > 0 && product.oldPrice && product.oldPrice > 0 && (
                                      <span className="text-[10px] line-through opacity-40">
                                        {currencySymbol}{product.oldPrice.toFixed(2)}
                                      </span>
                                    )}
                                    <p className="text-xs font-bold" style={{ color: settings.primaryColor || '#865d39' }}>
                                      {currencySymbol}{(((product.price > 0 ? product.price : (product.oldPrice || 0)) + (item.mealOptions?.sides.reduce((sum, s) => sum + s.price, 0) || 0)) * item.quantity).toFixed(2)}
                                    </p>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center opacity-80 shadow-sm border border-gray-100"
                                style={{ color: '#000000' }}
                              >
                                <Minus size={16} style={{ color: '#000000' }} />
                              </button>
                              <span className="font-bold text-sm" style={{ color: '#000000' }}>{item.quantity}</span>
                              <button 
                                onClick={() => {
                                  if (!item.mealOptions) {
                                    addToCart(product);
                                  } else {
                                    setCart(prev => prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
                                  }
                                }}
                                className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
                                style={{ backgroundColor: settings.primaryColor }}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold" style={{ color: '#000000' }}>{t.total}</span>
                        <span className="text-2xl font-bold" style={{ color: settings.primaryColor }}>
                          {currencySymbol}{cartTotal.toFixed(2)}
                        </span>
                      </div>
                      {cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult') && (
                        <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-100 text-[10px] text-yellow-800 font-medium">
                          {t.consultMessage}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => setCheckoutStep('form')}
                      className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      {t.next}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="text-center space-y-1">
                      <h3 className="text-xl font-serif font-bold" style={{ color: '#000000' }}>{t.orderDetails}</h3>
                      {settings.checkoutTitle && (
                        <p className="text-sm font-medium italic leading-relaxed px-4" style={{ color: '#000000' }}>
                          {settings.checkoutTitle}
                        </p>
                      )}
                    </div>

                    {(settings.infoBlock1Title || settings.infoBlock1Text || settings.infoBlock2Title || settings.infoBlock2Text) && (
                      <div className="grid grid-cols-1 gap-3">
                        {settings.infoBlock1Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock1Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock1Text}</p>
                          </div>
                        )}
                        {settings.infoBlock2Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock2Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock2Text}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleFinalizar} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.fullName}</label>
                        <input 
                          required
                          type="text" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.nome}
                          onChange={e => setFormData({...formData, nome: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.phone}</label>
                          <input 
                            required
                            type="tel" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.telefone}
                            onChange={e => {
                              let val = e.target.value.replace(/\D/g, '');
                              const countryCode = settings.whatsappCountryCode || '+55';
                              if (countryCode === '+1') {
                                if (val.length > 10) val = val.slice(0, 10);
                                if (val.length > 6) val = `(${val.slice(0, 3)}) ${val.slice(3, 6)}-${val.slice(6)}`;
                                else if (val.length > 3) val = `(${val.slice(0, 3)}) ${val.slice(3)}`;
                              } else {
                                if (val.length > 11) val = val.slice(0, 11);
                                if (val.length > 7) val = `(${val.slice(0, 2)}) ${val.slice(2, 7)}-${val.slice(7)}`;
                                else if (val.length > 2) val = `(${val.slice(0, 2)}) ${val.slice(2)}`;
                              }
                              setFormData({...formData, telefone: val});
                            }}
                            placeholder={settings.whatsappCountryCode === '+1' ? '(999) 999-9999' : '(99) 99999-9999'}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">
                            {settings.whatsappCountryCode === '+55' ? 'Aniversário (Dia/Mês)' : t.birthday}
                          </label>
                          <input 
                            required
                            type="text" 
                            placeholder={settings.whatsappCountryCode === '+55' ? 'DD/MM' : t.birthdayPlaceholder}
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.aniversario}
                            onChange={e => {
                              let val = e.target.value.replace(/\D/g, '');
                              if (val.length > 4) val = val.slice(0, 4);
                              if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                              setFormData({...formData, aniversario: val});
                            }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.email}</label>
                        <input 
                          required
                          type="email" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.email}
                          onChange={e => setFormData({...formData, email: e.target.value})}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.street}</label>
                          <input 
                            required
                            type="text" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.street}
                            onChange={e => setFormData({...formData, street: e.target.value})}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-xs font-bold uppercase text-black">{t.number}</label>
                            <input 
                              type="text" 
                              className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                              style={{ '--tw-ring-color': settings.primaryColor } as any}
                              value={formData.number}
                              onChange={e => setFormData({...formData, number: e.target.value})}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold uppercase text-black">{t.zipCode}</label>
                            <input 
                              required
                              type="text" 
                              className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                              style={{ '--tw-ring-color': settings.primaryColor } as any}
                              value={formData.zipCode}
                              onChange={e => setFormData({...formData, zipCode: e.target.value})}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.city}</label>
                          <input 
                            required
                            type="text" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.city}
                            onChange={e => setFormData({...formData, city: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.observation}</label>
                        <textarea 
                          rows={2}
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.observacao}
                          onChange={e => setFormData({...formData, observacao: e.target.value})}
                        />
                      </div>

                      {/* Choice for Send Mode */}
                      <div className="space-y-2 p-3.5 bg-white/45 rounded-2xl border border-white/20 shadow-sm">
                        <label className="text-[10px] font-black uppercase text-black block tracking-wider">
                          {settings.language === 'en' ? 'Send Order Via:' : 'Enviar Pedido por:'}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setCheckoutMethod('whatsapp')}
                            className={cn(
                              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs transition-all active:scale-95",
                              checkoutMethod === 'whatsapp' 
                                ? "bg-green-600 text-white shadow-sm border border-green-700/20" 
                                : "bg-white border border-black/10 text-black hover:bg-white"
                            )}
                          >
                            <MessageCircle size={14} />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCheckoutMethod('sms')}
                            className={cn(
                              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs transition-all active:scale-95",
                              checkoutMethod === 'sms' 
                                ? "bg-sky-600 text-white shadow-sm border border-sky-700/20" 
                                : "bg-white border border-black/10 text-black hover:bg-white"
                            )}
                          >
                            <MessageSquare size={14} />
                            <span>SMS</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-4">
                        <button 
                          type="button"
                          onClick={() => setCheckoutStep('summary')}
                          className="px-6 py-4 rounded-xl bg-white border border-gray-200 font-bold"
                          style={{ color: '#000000' }}
                        >
                          {t.back}
                        </button>
                        <button 
                          type="submit"
                          className="flex-grow py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95"
                          style={{ backgroundColor: settings.primaryColor }}
                        >
                          {t.finish}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCustomModalOpen && selectedProductForCustom && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCustomModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#ece6db] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] force-dark-headings"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-white/30">
                <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>{t.customCakeTitle}</h2>
                <button 
                  onClick={() => setIsCustomModalOpen(false)} 
                  className="p-2 hover:bg-white/50 rounded-full transition-colors"
                  style={{ color: '#000000' }}
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
                {/* Size Selection */}
                {selectedProductForCustom.hasSizes && selectedProductForCustom.sizes && selectedProductForCustom.sizes.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-black">Select Size / Portion</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedProductForCustom.sizes.map((size) => {
                        const isSelected = selectedSize?.id === size.id;
                        return (
                          <button
                            key={size.id}
                            type="button"
                            onClick={() => setSelectedSize(size)}
                            className={cn(
                              "p-4 rounded-xl border-2 transition-all flex flex-col items-start gap-1 w-full text-left bg-white",
                              isSelected 
                                ? "shadow-md scale-[1.02]" 
                                : "border-gray-200 hover:border-gray-300"
                            )}
                            style={{ borderColor: isSelected ? (settings.primaryColor || '#865d39') : 'transparent' }}
                          >
                            <span className="font-bold text-sm text-black">
                              {size.name}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              {size.oldPrice && size.oldPrice > 0 && (
                                <span className="text-xs line-through opacity-40 font-medium">
                                  {currencySymbol}{size.oldPrice.toFixed(2)}
                                </span>
                              )}
                              <span className="text-sm font-extrabold" style={{ color: settings.primaryColor || '#865d39' }}>
                                {currencySymbol}{size.price.toFixed(2)}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Ingredient Exclusions */}
                {selectedProductForCustom.isMeal && selectedProductForCustom.ingredients && (() => {
                  const ingredientsList = selectedProductForCustom.ingredients
                    .split(',')
                    .map(i => i.trim())
                    .filter(Boolean);
                  if (ingredientsList.length === 0) return null;
                  return (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{t.excludeIngredients}</h3>
                      <div className="flex flex-wrap gap-2">
                        {ingredientsList.map((ingredient, idx) => {
                          const isSelected = mealSelections.removals.includes(ingredient);
                          return (
                            <button 
                              key={idx}
                              onClick={() => {
                                if (isSelected) {
                                  setMealSelections({
                                    ...mealSelections,
                                    removals: mealSelections.removals.filter(r => r !== ingredient)
                                  });
                                } else {
                                  setMealSelections({
                                    ...mealSelections,
                                    removals: [...mealSelections.removals, ingredient]
                                  });
                                }
                              }}
                              className={cn(
                                "px-4 py-2 rounded-full border-2 font-bold transition-all text-sm",
                                isSelected 
                                  ? "bg-red-500 border-red-500 text-white shadow-md" 
                                  : "bg-white/50 border-transparent text-black"
                              )}
                            >
                              {ingredient}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Sides & Swaps Selection */}
                {selectedProductForCustom.isMeal && selectedProductForCustom.allowedSides && selectedProductForCustom.allowedSides.length > 0 && (
                  (() => {
                    const allowedSidesList = (selectedProductForCustom.allowedSides || [])
                      .map(id => sides.find(s => s.id === id))
                      .filter(Boolean) as Side[];
                    
                    const regularSides = allowedSidesList.filter(s => s.type !== 'swap');
                    const swapSides = allowedSidesList.filter(s => s.type === 'swap');

                    if (regularSides.length === 0 && swapSides.length === 0) return null;

                    const renderSideItem = (side: Side) => {
                      const qty = sideQuantities[side.id] || 0;
                      return (
                        <div 
                          key={side.id}
                          className={cn(
                            "p-4 rounded-xl border-2 font-bold transition-all flex flex-col gap-3",
                            qty > 0 
                              ? "bg-white border-blue-500 shadow-md" 
                              : "bg-white/50 border-transparent text-black"
                          )}
                        >
                          <div className="flex justify-between items-center">
                            <span className={qty > 0 ? "text-blue-600" : "text-black"}>{side.name}</span>
                            <span className="text-xs opacity-60 text-black">
                              {side.price > 0 ? `+ ${currencySymbol}${(side.price * (qty > 0 ? qty : 1)).toFixed(2)}` : 'Free'}
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-4">
                            <button 
                              onClick={() => setSideQuantities(prev => ({ ...prev, [side.id]: Math.max(0, (prev[side.id] || 0) - 1) }))}
                              className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-black active:scale-95 transition-transform cursor-pointer"
                            >
                              <Minus size={16} />
                            </button>
                            <span className="w-4 text-center text-black">{qty}</span>
                            <button 
                              onClick={() => setSideQuantities(prev => ({ ...prev, [side.id]: (prev[side.id] || 0) + 1 }))}
                              className="w-8 h-8 rounded-full text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                              style={{ backgroundColor: settings.primaryColor }}
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    };

                    return (
                      <div className="space-y-6">
                        {regularSides.length > 0 && (
                          <div className="space-y-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-black">{t.chooseSides}</h3>
                            <div className="grid grid-cols-1 gap-2">
                              {regularSides.map(renderSideItem)}
                            </div>
                          </div>
                        )}
                        {swapSides.length > 0 && (
                          <div className="space-y-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-800">
                              {settings.language === 'en' ? 'Swap Options (Swap)' : 'Opções de Troca (Swap)'}
                            </h3>
                            <div className="grid grid-cols-1 gap-2">
                              {swapSides.map(renderSideItem)}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>

              <div className="p-6 bg-white/30 border-t border-gray-200">
                <button 
                  onClick={addMealToCart}
                  className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95 flex items-center justify-center gap-2"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  <span>{t.addToCart}</span>
                  <span className="text-sm opacity-80 font-normal">
                    ({currencySymbol} {(
                      (selectedProductForCustom.hasSizes && selectedSize ? selectedSize.price : (selectedProductForCustom.price > 0 ? selectedProductForCustom.price : (selectedProductForCustom.oldPrice || 0))) + 
                      Object.entries(sideQuantities).reduce((sum, [id, qty]) => {
                        const side = sides.find(s => s.id === id);
                        return sum + (side ? side.price * (qty as number) : 0);
                      }, 0)
                    ).toFixed(2)})
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDietsModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDietsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-[#ece6db] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] force-dark-headings text-black"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-white/30 font-serif">
                <h2 className="text-2xl font-bold tracking-tight" style={{ color: settings.primaryColor || '#000000' }}>
                  {settings.language === 'en' ? 'Personalized Diets' : 'Dietas Personalizadas'}
                </h2>
                <button 
                  onClick={() => setIsDietsModalOpen(false)} 
                  className="p-2 hover:bg-white/50 rounded-full transition-colors text-black"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-6">
                <p className="text-sm font-medium leading-relaxed">
                  {settings.language === 'en' 
                    ? "Reach your health and lifestyle goals with our fully custom nutrition plans! Tell us what you like, what you avoid, and your current dietary requirements, and we'll craft the perfect daily or weekly food menu just for you."
                    : "Alcance seus objetivos de saúde e estilo de vida com nossos planos nutricionais totalmente personalizados! Diga-nos do que você gosta, o que evita e suas necessidades alimentares atuais, e criaremos o cardápio diário ou semanal perfeito para você de acordo com seus objetivos."
                  }
                </p>
                
                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-3 bg-white/40 p-3 rounded-2xl border border-white/20">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-orange-100 text-orange-600 font-bold flex-shrink-0">1</div>
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wide text-black">
                        {settings.language === 'en' ? 'Custom Portions' : 'Porções sob Medida'}
                      </h4>
                      <p className="text-xs opacity-60 text-black">
                        {settings.language === 'en' ? 'Calculated grams and macro distribution.' : 'Gramatura exata e cálculo de macros.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white/40 p-3 rounded-2xl border border-white/20">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-orange-100 text-orange-600 font-bold flex-shrink-0">2</div>
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wide text-black">
                        {settings.language === 'en' ? 'Ingredient Exclusions' : 'Exclusão de Alérgenos'}
                      </h4>
                      <p className="text-xs opacity-60 text-black">
                        {settings.language === 'en' ? '100% free of ingredients you choose to avoid.' : '100% livre dos ingredientes que você deseja evitar.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white/40 p-3 rounded-2xl border border-white/20">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-orange-100 text-orange-600 font-bold flex-shrink-0">3</div>
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wide text-black">
                        {settings.language === 'en' ? 'Flexible Delivery' : 'Entregas Periódicas'}
                      </h4>
                      <p className="text-xs opacity-60 text-black">
                        {settings.language === 'en' ? 'Freshly prepared meals shipped on custom schedules.' : 'Pratos preparados na hora entregues no seu cronograma.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <a
                    href={`https://wa.me/${(settings.whatsappNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                      settings.language === 'en' 
                        ? `Hi! I'm interested in the Personalized Diets plan. Can you give me more details on how it works and the custom pricing?` 
                        : `Olá! Tenho interesse no plano de Dietas Personalizadas. Gostaria de saber mais informações sobre o funcionamento e orçamentos.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-6 rounded-full font-bold text-sm tracking-widest uppercase text-white shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer block text-center"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {settings.language === 'en' ? 'Inquire on WhatsApp' : 'Consultar no WhatsApp'}
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDetailsModalOpen && selectedProductForDetails && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-[#ece6db] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-black"
            >
              <div className="relative w-full h-56 sm:h-64 overflow-hidden bg-white/50 flex-shrink-0">
                <img 
                  src={selectedProductForDetails.image} 
                  alt={selectedProductForDetails.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setIsDetailsModalOpen(false)}
                  className="absolute top-4 right-4 p-2.5 bg-black/50 text-white hover:bg-black/75 rounded-full transition-colors cursor-pointer select-none focus:outline-none flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 sm:p-7 overflow-y-auto space-y-4 flex-grow">
                <h2 className="text-2xl sm:text-3xl font-serif font-bold italic text-black/90 tracking-tight leading-tight">
                  {selectedProductForDetails.title}
                </h2>
                
                <p className="text-xl sm:text-2xl font-bold font-sans" style={{ color: settings.primaryColor }}>
                  {selectedProductForDetails.hasSizes && selectedProductForDetails.sizes && selectedProductForDetails.sizes.length > 0 ? (
                    `${currencySymbol}${Math.min(...selectedProductForDetails.sizes.map(s => s.price)).toFixed(2)}`
                  ) : (
                    `${currencySymbol}${(selectedProductForDetails.price > 0 ? selectedProductForDetails.price : (selectedProductForDetails.oldPrice || 0)).toFixed(2)}`
                  )}
                </p>
                
                <div className="border-t border-black/10 pt-4 space-y-2">
                  <h4 className="text-[10px] font-sans font-black tracking-widest uppercase text-black/45">
                    {settings.language === 'en' ? 'Description' : 'Descrição'}
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-black/75 leading-relaxed font-sans whitespace-pre-line">
                    {selectedProductForDetails.description || (settings.language === 'en' ? 'No description available.' : 'Nenhuma descrição disponível.')}
                  </p>
                </div>
              </div>

              <div className="p-6 bg-white/20 border-t border-black/5 space-y-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsDetailsModalOpen(false);
                    addToCart(selectedProductForDetails);
                  }}
                  className="w-full py-3.5 px-6 rounded-full font-serif font-black text-xs sm:text-sm tracking-wider uppercase text-white shadow-md active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5 focus:outline-none"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  <Plus size={16} />
                  <span>{settings.language === 'en' ? 'Add to Cart' : 'Adicionar ao Pedido'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDetailsModalOpen(false)}
                  className="w-full py-3 px-6 rounded-full font-serif font-black text-[10px] sm:text-[11px] tracking-wider uppercase bg-black/5 hover:bg-black/10 text-black/75 transition-all cursor-pointer focus:outline-none text-center"
                >
                  {settings.language === 'en' ? 'Close Details' : 'Fechar Detalhes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
