'use client';
import { useState } from 'react';
import CopyButton from '@/components/CopyButton';

// Ready-to-paste code samples in a few languages, with the customer's own URL and key filled in.
export default function CodeTabs({ endpoint, apiKey }: { endpoint: string; apiKey: string }) {
  const samples: Record<string, string> = {
    cURL: `# Check your balance
curl -X POST ${endpoint} \\
  -d key=${apiKey} \\
  -d action=balance

# Place an order
curl -X POST ${endpoint} \\
  -d key=${apiKey} \\
  -d action=add \\
  -d service=97 \\
  -d link=https://instagram.com/yourname \\
  -d quantity=1000`,
    PHP: `<?php
function elmaboost(array $params) {
    $params['key'] = '${apiKey}';
    $ch = curl_init('${endpoint}');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $res = curl_exec($ch);
    curl_close($ch);
    return json_decode($res, true);
}

print_r(elmaboost(['action' => 'balance']));
print_r(elmaboost(['action' => 'add', 'service' => 97,
    'link' => 'https://instagram.com/yourname', 'quantity' => 1000]));
print_r(elmaboost(['action' => 'status', 'order' => 1042]));`,
    Python: `import requests

API = "${endpoint}"
KEY = "${apiKey}"

def elmaboost(**params):
    params["key"] = KEY
    return requests.post(API, data=params, timeout=30).json()

print(elmaboost(action="balance"))
print(elmaboost(action="add", service=97,
                link="https://instagram.com/yourname", quantity=1000))
print(elmaboost(action="status", order=1042))`,
    'Node.js': `const API = "${endpoint}";
const KEY = "${apiKey}";

async function elmaboost(params) {
  const res = await fetch(API, {
    method: "POST",
    body: new URLSearchParams({ key: KEY, ...params }),
  });
  return res.json();
}

console.log(await elmaboost({ action: "balance" }));
console.log(await elmaboost({ action: "add", service: 97,
  link: "https://instagram.com/yourname", quantity: 1000 }));
console.log(await elmaboost({ action: "status", order: 1042 }));`,
  };
  const [tab, setTab] = useState('cURL');
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Language" className="no-scrollbar flex max-w-full gap-2 overflow-x-auto">
          {Object.keys(samples).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={k === tab} onClick={() => setTab(k)}
              className={`${k === tab ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{k}</button>
          ))}
        </div>
        <CopyButton text={samples[tab]} label="Copy code" />
      </div>
      <pre className="max-h-96 overflow-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-mist">{samples[tab]}</pre>
    </div>
  );
}
