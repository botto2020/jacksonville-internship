exports.handler = async (event) => {
  const reply = (statusCode, data) => ({
    statusCode,
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== 'POST') {
    return reply(405, { success: false });
  }

  if (
    !process.env.APPS_SCRIPT_SECRET ||
    !process.env.APPS_SCRIPT_URL ||
    process.env.APPLICATIONS_ENABLED !== 'true'
  ) {
    console.error('Backend configuration missing or disabled');
    return reply(503, { success: false });
  }

  try {
    if (!event.body || event.body.length > 4300000) {
      console.error('Invalid request size');
      return reply(400, { success: false });
    }

    const data = JSON.parse(event.body);

    data.secret = process.env.APPS_SCRIPT_SECRET;

    console.log('Forwarding application to Google');

    const res = await fetch(process.env.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain'
      },
      body: JSON.stringify(data),
      redirect: 'follow'
    });

    console.log('Google HTTP status:', res.status);

    const result = await res.json();
    console.log('Diagnostic:', result.diagnostic || 'None');

    console.log('Application accepted:', result.success === true);

    console.log(
      'Failure category:',
      result.message === 'Unauthorized request'
        ? 'Authentication failed'
        : result.success === true
          ? 'None'
          : 'Google rejected application'
    );

    return reply(
      result.success === true ? 200 : 400,
      { success: result.success === true }
    );

  } catch (error) {
    console.error('Backend error type:', error.name);
    return reply(502, { success: false });
  }
};

