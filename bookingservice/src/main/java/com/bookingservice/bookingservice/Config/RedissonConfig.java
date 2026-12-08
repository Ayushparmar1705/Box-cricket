package com.bookingservice.bookingservice.Config;

import org.redisson.Redisson;
import org.redisson.api.RedissonClient;
import org.redisson.config.Config;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RedissonConfig {

    @Value("${spring.data.redis.host:localhost}")
    private String redisHost;

    @Value("${spring.data.redis.port:6379}")
    private int redisPort;

    @Value("${REDIS_URL:}")
    private String redisUrl;

    @Bean(destroyMethod = "shutdown")
    public RedissonClient redissonClient() {
        try {
            Config config = new Config();
            String address = (redisUrl != null && !redisUrl.isBlank())
                    ? redisUrl.trim()
                    : "redis://" + redisHost + ":" + redisPort;

            config.useSingleServer()
                    .setAddress(address)
                    .setConnectTimeout(3000)
                    .setRetryAttempts(1);

            return Redisson.create(config);
        } catch (Exception e) {
            System.out.println("WARNING: Redis not reachable (" + e.getMessage() + "). Falling back to in-memory lock.");
            return null;
        }
    }
}
