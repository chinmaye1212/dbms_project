import React, { useState, useRef, useEffect } from 'react';
import { dbService } from '../database';
import { TerminalLine } from '../types';
import { formatASCIITable } from '../utils/asciiTable';
import { Terminal, Database, Play, RotateCcw, AlertCircle, HelpCircle, ChevronRight, CornerDownLeft, Table } from 'lucide-react';

interface MySQLTerminalProps {
  onExecuteQuery?: (sql: string) => void;
}

export default function MySQLTerminal({ onExecuteQuery }: MySQLTerminalProps) {
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    { type: 'system', text: 'Welcome to the Virtual MySQL monitor.  Commands must end with a semicolon (;).' },
    { type: 'system', text: 'Your connection ID: 41. Server: AlaSQL (MySQL 8.0 Compatibility Emulation).' },
    { type: 'system', text: "Type 'HELP;' or click any template above to execute. Semicolons are required to submit." }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([
    'SELECT * FROM products;',
    'SELECT * FROM orders;',
    "UPDATE products SET price = 29.99 WHERE id = 2;",
    "SELECT p.name, r.rating, r.comment FROM reviews r JOIN products p ON r.product_id = p.id;"
  ]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [currentBuffer, setCurrentBuffer] = useState(''); // Holds multi-line queries prior to ";"
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'customers' | 'reviews' | 'order_items'>('products');

  const logEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLines]);

  // Handle focus on terminal body click
  const handleTerminalClick = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const executeSQL = (queryText: string) => {
    const trimmedInput = queryText.trim();
    if (!trimmedInput) return;

    // Check if user typed "help"
    const lowerQuery = trimmedInput.replace(/;+$/, '').trim().toLowerCase();
    
    if (lowerQuery === 'help' || lowerQuery === 'h') {
      setTerminalLines(prev => [
        ...prev,
        { type: 'input', text: queryText },
        { 
          type: 'system', 
          text: `List of active tables:\n` +
                `- products     : Clothing inventory and images\n` +
                `- customers    : Registered customers\n` +
                `- orders       : Completed transactions\n` +
                `- order_items  : Line items linking orders & products\n` +
                `- reviews      : Customer reviews for individual clothing\n\n` +
                `Useful SQL command shortcuts:\n` +
                `- SELECT * FROM products;          (Get all stock)\n` +
                `- SELECT * FROM orders;            (Check client checkout logs)\n` +
                `- UPDATE products SET stock = 10;  (Refill shop quantities)\n` +
                `- DELETE FROM reviews WHERE id = 1;(Remove items)\n` +
                `- SHOW TABLES;                     (Display database catalogs)`
        }
      ]);
      return;
    }

    if (lowerQuery === 'clear' || lowerQuery === 'cls') {
      setTerminalLines([]);
      return;
    }

    if (lowerQuery === 'reset' || lowerQuery === 'reload' || lowerQuery === 'reseed') {
      dbService.init(true);
      setTerminalLines(prev => [
        ...prev,
        { type: 'input', text: queryText },
        { type: 'success', text: 'Database reset successfully! Sown with 8 items of clothing, 3 customers, 2 mock orders, and 3 high-quality reviews.' }
      ]);
      return;
    }

    // Run query inside DB Service
    const response = dbService.query(queryText);

    setTerminalLines(prev => {
      const updated = [...prev];
      updated.push({ type: 'input', text: queryText });

      if (response.success) {
        if (response.affectedRows !== undefined) {
          updated.push({ 
            type: 'success', 
            text: `Query OK, ${response.affectedRows} ${response.affectedRows === 1 ? 'row' : 'rows'} affected (0.01 sec)` 
          });
        } else {
          const asciiTable = formatASCIITable(response.data);
          updated.push({ type: 'output', text: asciiTable });
        }
      } else {
        updated.push({ type: 'error', text: `ERROR: ${response.error}` });
      }

      return updated;
    });

    if (onExecuteQuery) {
      onExecuteQuery(queryText);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const text = inputVal;
      setInputVal('');

      if (!text.trim()) return;

      // Add to SQL history log
      const fullLineInProcess = currentBuffer ? `${currentBuffer} ${text}` : text;
      
      // Determine if query ends with Semicolon OR represents an instant system command
      const isSystemCmd = ['clear', 'cls', 'help', 'reset'].includes(text.toLowerCase().replace(/;+$/, '').trim());
      const isCompleteQuery = text.trim().endsWith(';') || isSystemCmd;

      if (isCompleteQuery) {
        // Run full query
        executeSQL(fullLineInProcess);
        
        // Save to commandHistory (if different from last query)
        if (commandHistory[commandHistory.length - 1] !== fullLineInProcess) {
          setCommandHistory(prev => [...prev, fullLineInProcess]);
        }
        setHistoryIndex(-1);
        setCurrentBuffer('');
      } else {
        // Query is multi-line
        setTerminalLines(prev => [
          ...prev,
          { type: 'input', text: currentBuffer ? `    -> ${text}` : `mysql> ${text}` }
        ]);
        setCurrentBuffer(fullLineInProcess);
      }
    } 
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;

      const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(newIndex);
      setInputVal(commandHistory[newIndex]);
    } 
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;

      if (historyIndex === commandHistory.length - 1) {
        setHistoryIndex(-1);
        setInputVal('');
      } else {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setInputVal(commandHistory[newIndex]);
      }
    }
  };

  // Quick SQL templates runner
  const runTemplate = (sql: string) => {
    executeSQL(sql);
    // Add to commandHistory
    if (commandHistory[commandHistory.length - 1] !== sql) {
      setCommandHistory(prev => [...prev, sql]);
    }
  };

  const quickTemplates = [
    { label: '📦 Apparel Stock', sql: 'SELECT id, name, price, stock FROM products;' },
    { label: '💰 Order Invoices', sql: 'SELECT * FROM orders;' },
    { label: '👥 Customer List', sql: 'SELECT * FROM customers;' },
    { label: '⚡ 20% Off Outerwear', sql: "UPDATE products SET price = price * 0.8 WHERE category = 'Outerwear';" },
    { label: '⭐ Premium Reviews', sql: "SELECT r.reviewer_name, p.name, r.rating, r.comment FROM reviews r JOIN products p ON r.product_id = p.id WHERE r.rating = 5;" },
  ];

  const schemas = dbService.getSchema();

  return (
    <div id="mysql-client-root" className="flex flex-col h-[500px] md:h-full bg-[#111113] text-gray-200 border border-gray-100 rounded-none overflow-hidden shadow-sm font-mono text-xs">
      
      {/* Visual Workspace & Metadata Database Inspector */}
      <div className="bg-white border-b border-gray-100 px-5 py-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-gray-900 font-sans font-bold text-xs tracking-widest uppercase">
            <Database className="w-4 h-4 text-gray-400" id="db-icon" />
            <span>MySQL Schema Inspector</span>
          </div>
          <button 
            onClick={() => {
              dbService.init(true);
              setTerminalLines(prev => [
                ...prev,
                { type: 'system', text: '--- DATABASE RE-INITIALIZED & SEEDED LIMITS ---' }
              ]);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-gray-800 text-[9px] uppercase tracking-widest text-white font-bold font-sans transition rounded-none"
            title="Reset active tables to seed data"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Seed DB</span>
          </button>
        </div>

        {/* Dynamic Interactive DB Column Tabs */}
        <div className="flex flex-wrap gap-1">
          {Object.keys(schemas).map((tableName) => (
            <button
              key={tableName}
              onClick={() => setActiveTab(tableName as any)}
              className={`px-3 py-1.5 text-[10px] font-sans font-bold uppercase tracking-wider transition rounded-none border ${
                activeTab === tableName
                  ? 'bg-black border-black text-white'
                  : 'bg-gray-50 border-gray-200 text-gray-500 hover:text-black hover:border-gray-400'
              }`}
            >
              {tableName}
            </button>
          ))}
        </div>

        {/* Table Schema Inspector Display */}
        <div className="bg-gray-55/80 p-3 rounded-none border border-gray-150 mt-0.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-gray-900 text-[9px] font-sans font-bold uppercase tracking-wider">
            <Table className="w-3.5 h-3.5 text-gray-400" />
            <span>COLUMNS STRUCTURE REFERENCE (Click tags to inject):</span>
          </div>
          <div className="flex flex-wrap gap-1 px-1 mt-1">
            {schemas[activeTab].map((col) => (
              <span
                key={col}
                onClick={() => {
                  if (inputVal.length > 0) {
                    setInputVal(prev => prev + ' ' + col);
                  } else {
                    setInputVal(`SELECT ${col} FROM ${activeTab};`);
                  }
                  if (inputRef.current) {
                    inputRef.current.focus();
                  }
                }}
                className="cursor-pointer px-2 py-1 text-[9px] font-mono text-gray-700 bg-white hover:bg-gray-100 border border-gray-200 transition select-none"
                title={`Click to inject ${col}`}
              >
                {col}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Quick query templates panel */}
      <div className="bg-[#fafafa] px-5 py-2.5 border-b border-gray-100 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
        <span className="text-[9px] text-gray-500 font-sans font-bold uppercase tracking-widest shrink-0">Templates:</span>
        <div className="flex items-center gap-1.5">
          {quickTemplates.map((tpl, i) => (
            <button
              key={i}
              onClick={() => runTemplate(tpl.sql)}
              className="px-2.5 py-1 text-[9px] font-sans font-bold uppercase tracking-wider text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 flex items-center gap-1 cursor-pointer shrink-0 transition"
            >
              <Play className="w-2.5 h-2.5 text-black" />
              <span>{tpl.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Terminal Header Chrome */}
      <div className="bg-[#18181a] px-4 py-2.5 flex items-center justify-between border-b border-[#2d2d30] shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
          <div className="w-2 h-2 rounded-full bg-gray-600"></div>
          <span className="ml-2 text-gray-400 text-[10px] font-mono select-none">mysql -u root -p active-db</span>
        </div>
        <div className="flex items-center gap-2 text-[9px] font-sans font-bold tracking-widest text-[#4ade80]">
          <span className="animate-pulse flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80]"></span>
            <span>MYSQL ENGINE CONTAINER ACTIVE</span>
          </span>
        </div>
      </div>

      {/* Terminal Interactive Log Output */}
      <div 
        onClick={handleTerminalClick}
        className="flex-1 overflow-y-auto p-5 flex flex-col gap-2 font-mono text-[11px] bg-[#111113] cursor-text leading-relaxed select-text"
        style={{ scrollbarWidth: 'thin' }}
      >
        {terminalLines.map((line, idx) => {
          if (line.type === 'input') {
            return (
              <div key={idx} className="text-[#f4f4f5] flex items-start gap-1 font-semibold">
                <span className="text-[#4ade80] font-bold shrink-0">
                  {line.text.startsWith('mysql>') || line.text.startsWith('    ->') ? '' : 'mysql> '}
                </span>
                <span className="whitespace-pre-wrap">{line.text}</span>
              </div>
            );
          } else if (line.type === 'error') {
            return (
              <div key={idx} className="text-red-400 bg-red-950/20 p-3 rounded-none border border-red-900/30 flex items-start gap-2 font-sans font-light">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="font-mono text-xs whitespace-pre-wrap">{line.text}</span>
              </div>
            );
          } else if (line.type === 'success') {
            return (
              <div key={idx} className="text-[#2dd4bf] font-semibold whitespace-pre-wrap pl-2.5 border-l-2 border-[#2dd4bf] py-0.5">
                {line.text}
              </div>
            );
          } else if (line.type === 'system') {
            return (
              <div key={idx} className="text-gray-500 whitespace-pre-wrap italic">
                {line.text}
              </div>
            );
          } else {
            // output table string format - uses pre to maintain spaces!
            return (
              <pre key={idx} className="text-gray-200 overflow-x-auto whitespace-pre font-mono py-1 rounded select-all selection:bg-gray-800 leading-tight">
                {line.text}
              </pre>
            );
          }
        })}
        <div ref={logEndRef} />
      </div>

      {/* Live Input Field Panel */}
      <div className="bg-[#0e0e0f] border-t border-[#1e1e21] p-3 flex items-center gap-1.5 shrink-0 select-none">
        <span className="text-[#4ade80] font-bold shrink-0 text-[11px] pl-1 select-none">
          {currentBuffer ? '    ->' : 'mysql>'}
        </span>
        <div className="flex-1 relative flex items-center">
          <input
            id="mysql-stdin"
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent border-none outline-none text-white font-mono text-[11px] focus:ring-0 p-0 pr-8 select-text caret-[#4ade80]"
            placeholder={currentBuffer ? "continue query; end with ;" : "select * from products;  (ends with ;)"}
            autoComplete="off"
            spellCheck="false"
          />
          {inputVal.trim().endsWith(';') && (
            <span className="absolute right-1 text-[#4ade80] flex items-center gap-1 bg-[#163a24]/50 px-1.5 py-0.5 rounded-none text-[9px] border border-[#235c39] pointer-events-none font-sans font-bold uppercase tracking-wider select-none">
              <span>Run</span>
              <CornerDownLeft className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
