import { useState, useEffect } from 'react';
import client from '../api/client';

export const useAbsensi = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await client.get('/absensi/status');
      setStatus(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStatus(); }, []);
  return { status, loading, refresh: fetchStatus };
};
