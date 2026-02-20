const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
const Logger = require('./utils/logger');

// Crear cliente de Discord
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ] 
});

// Colección de comandos
client.commands = new Collection();

// Inicializar logger
const logger = new Logger(client);

// Cargar comandos
const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        commands.push(command.data.toJSON());
        console.log(`✅ Comando cargado: ${command.data.name}`);
    } else {
        console.log(`⚠️ El archivo ${file} no tiene las propiedades requeridas.`);
    }
}

// Registrar comandos slash en Discord
const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
    try {
        console.log('🔄 Limpiando comandos antiguos...');
        
        // Primero, obtener todos los comandos actuales
        const existingCommands = await rest.get(
            Routes.applicationGuildCommands(config.clientId, config.guildId)
        );
        
        // Eliminar comandos existentes uno por uno
        for (const command of existingCommands) {
            await rest.delete(
                Routes.applicationGuildCommand(config.clientId, config.guildId, command.id)
            );
            console.log(`🗑️ Comando eliminado: ${command.name}`);
        }
        
        console.log('✅ Comandos antiguos eliminados correctamente!');
        console.log('🔄 Registrando nuevos comandos...');
        
        // Registrar los nuevos comandos
        const data = await rest.put(
            Routes.applicationGuildCommands(config.clientId, config.guildId),
            { body: commands }
        );
        
        console.log(`✅ ${data.length} comandos registrados exitosamente!`);
    } catch (error) {
        console.error('❌ Error al registrar comandos:', error);
    }
})();

// Evento cuando el bot está listo
client.once('ready', () => {
    console.log(`✅ Bot conectado como ${client.user.tag}`);
    console.log(`📊 Servidores: ${client.guilds.cache.size}`);
    console.log(`👥 Usuarios totales: ${client.users.cache.size}`);
    
    // Enviar mensaje de inicio al canal de logs
    const logChannel = client.channels.cache.get(config.canales.logs);
    if (logChannel) {
        logChannel.send(`✅ Bot iniciado correctamente a las ${new Date().toLocaleString()}`);
    }
});

// Manejar interacciones (comandos slash)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) {
        // Si el comando no existe en nuestra colección, responder con error
        return interaction.reply({ 
            content: '❌ Este comando no existe o ha sido descontinuado.', 
            ephemeral: true 
        });
    }

    try {
        await command.execute(interaction, client, logger);
    } catch (error) {
        console.error('Error ejecutando comando:', error);
        
        // Log de error
        await logger.logError(interaction.commandName, interaction.user, error);
        
        // Verificar si ya se respondió a la interacción
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ 
                content: '❌ Hubo un error al ejecutar este comando.', 
                ephemeral: true 
            });
        } else {
            await interaction.reply({ 
                content: '❌ Hubo un error al ejecutar este comando.', 
                ephemeral: true 
            });
        }
    }
});

// Manejar errores no capturados
process.on('unhandledRejection', async (error) => {
    console.error('❌ Unhandled promise rejection:', error);
    
    // Intentar enviar error al canal de logs
    try {
        const logChannel = await client.channels.fetch(config.canales.logs).catch(() => null);
        if (logChannel) {
            await logChannel.send(`❌ **Error no manejado:**\n\`\`\`${error.message}\`\`\``);
        }
    } catch (err) {
        console.error('Error al enviar log de error no manejado:', err);
    }
});

// Iniciar sesión del bot
client.login(config.token).catch(error => {
    console.error('❌ Error al iniciar sesión:', error);
    process.exit(1);
});