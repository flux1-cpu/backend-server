// GrimHub Logging Worker - Stores successful trade logs
// Works entirely in browser - Chromebook friendly!

export default {
  async fetch(request, env) {
    // Handle CORS (so your website can talk to this worker)
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Handle preflight requests (browser check)
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // GET request - retrieve all logs (for your website to display)
    if (request.method === "GET") {
      try {
        // Get logs from KV storage
        const logs = await env.GRIMHUB_LOGS.get("grimhub_logs", { type: "json" }) || [];
        
        // Sort newest first
        logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        // Keep only last 100 logs
        const recentLogs = logs.slice(0, 100);
        
        return new Response(JSON.stringify(recentLogs), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: "Failed to fetch logs" }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }
    }

    // POST request - add new log (called by your Polsec script when trade succeeds)
    if (request.method === "POST") {
      try {
        const newLog = await request.json();
        
        // Add server timestamp
        newLog.serverTimestamp = new Date().toISOString();
        
        // Get existing logs
        const existingLogs = await env.GRIMHUB_LOGS.get("grimhub_logs", { type: "json" }) || [];
        
        // Add new log to the beginning
        existingLogs.unshift(newLog);
        
        // Keep only last 200 logs
        if (existingLogs.length > 200) existingLogs.pop();
        
        // Save back to KV
        await env.GRIMHUB_LOGS.put("grimhub_logs", JSON.stringify(existingLogs));
        
        return new Response(JSON.stringify({ success: true }), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: "Failed to save log" }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }
    }

    return new Response("Method not allowed", { status: 405 });
  },
};
