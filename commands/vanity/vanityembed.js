const {
    EmbedBuilder,
    SlashCommandBuilder,
    ButtonBuilder,
    ButtonStyle,
    ActionRowBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits,
    Colors
} = require('discord.js');
const Vanity = require('../../Schemas.js/vanitySchema.js');

function replaceVars(str, interaction, vanityData) {
    if (!str) return str;
    return str
        .replace(/{user}/gi, `<@${interaction.user.id}>`)
        .replace(/{username}/gi, interaction.user.username)
        .replace(/{server_name}/gi, interaction.guild.name)
        .replace(/{vanity}/gi, vanityData.vanity || 'your-vanity')
        .replace(/{role}/gi, vanityData.vanityRole ? `<@&${vanityData.vanityRole}>` : '@YourRole')
        .replace(/{server_avatar}/gi, interaction.guild.iconURL({ dynamic: true, size: 256 }) || '')
        .replace(/{user_avatar}/gi, interaction.user.displayAvatarURL({ dynamic: true, size: 256 }) || '');
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('embed')
        .setDescription('embed setups')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('vanity')
                .setDescription('setup the vanity embed')
        ),

    async execute(interaction) {
        // Fetch or create the user's vanity data
        let vanityData;
        try {
            vanityData = await Vanity.findOne({ userid: interaction.user.id, guildId: interaction.guild.id }) ||
                new Vanity({ userid: interaction.user.id, guildId: interaction.guild.id });
        } catch (error) {
            console.error('Database error in execute:', error.message);
            await interaction.reply({ content: 'error ! please contact herillusions with screenshot !', ephemeral: true });
            return;
        }
        // Build the embed
        const embed = new EmbedBuilder()
            .setTitle(replaceVars(vanityData.title, interaction, vanityData) || 'Vanity Embed Setup')
            .setDescription(replaceVars(vanityData.description, interaction, vanityData) || 'Use the buttons below to customize your vanity embed!\nYou can set the title, description, color, images, author, footer, timestamp, and channel. Once you are done, you can enable or disable the embed.')
            .setColor(vanityData.color || Colors.Greyple);
        if (vanityData.footer) {
            const footerObj = { text: replaceVars(vanityData.footer, interaction, vanityData) };
            if (vanityData.footerIcon) footerObj.iconURL = replaceVars(vanityData.footerIcon, interaction, vanityData);
            embed.setFooter(footerObj);
        }
        if (vanityData.timestamp) embed.setTimestamp();
        if (vanityData.image) embed.setImage(replaceVars(vanityData.image, interaction, vanityData));
        if (vanityData.thumbnail) embed.setThumbnail(replaceVars(vanityData.thumbnail, interaction, vanityData));
        if (vanityData.author) {
            const authorObj = { name: replaceVars(vanityData.author, interaction, vanityData) };
            if (vanityData.authorIcon) authorObj.iconURL = replaceVars(vanityData.authorIcon, interaction, vanityData);
            embed.setAuthor(authorObj);
        }
        // Build the buttons
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('vanity_basicinfo')
                .setLabel('basics (title, description, color)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_images')
                .setLabel('images (main image, thumbnail)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_author')
                .setLabel('author (name, icon)')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('vanity_variables')
                .setLabel('variables')
                .setStyle(ButtonStyle.Success)
        );
        const buttons2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('vanity_footer')
                .setLabel('footer (text, icon)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_timestamp')
                .setLabel('timestamp')
                .setStyle(vanityData.timestamp ? ButtonStyle.Success : ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('vanity_enable')
                .setLabel(vanityData.enabled ? 'Disable' : 'Enable')
                .setStyle(vanityData.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        );
        await interaction.reply({ embeds: [embed], components: [row, buttons2] });
    },

    async handleModal(interaction) {
        let vanityData;
        try {
            vanityData = await Vanity.findOne({ userid: interaction.user.id, guildId: interaction.guild.id }) ||
                new Vanity({ userid: interaction.user.id, guildId: interaction.guild.id });
        } catch (error) {
            console.error('Database error in modal handler:', error.message);
            await interaction.reply({ content: 'error ! please contact herillusions with screenshot !', flags: 64 });
            return;
        }
        if (interaction.customId === 'vanity_basicinfo_modal') {
            const title = interaction.fields.getTextInputValue('vanity_title');
            const description = interaction.fields.getTextInputValue('vanity_description');
            const color = interaction.fields.getTextInputValue('vanity_color');
            vanityData.title = title.trim() || undefined;
            vanityData.description = description.trim() || undefined;
            vanityData.color = color.trim() || undefined;
            await vanityData.save();
        } else if (interaction.customId === 'vanity_author_modal') {
            const author = interaction.fields.getTextInputValue('vanity_author_name');
            const authorIcon = interaction.fields.getTextInputValue('vanity_author_url');
            vanityData.author = author.trim() || undefined;
            vanityData.authorIcon = authorIcon.trim() || undefined;
            await vanityData.save();
        } else if (interaction.customId === 'vanity_footer_modal') {
            const footer = interaction.fields.getTextInputValue('vanity_footer_text');
            const footerIcon = interaction.fields.getTextInputValue('vanity_footer_icon');
            vanityData.footer = footer.trim() || undefined;
            vanityData.footerIcon = footerIcon.trim() || undefined;
            await vanityData.save();
        } else if (interaction.customId === 'vanity_images_modal') {
            const image = interaction.fields.getTextInputValue('vanity_big_image');
            const thumbnail = interaction.fields.getTextInputValue('vanity_thumbnail');
            vanityData.image = image.trim() || undefined;
            vanityData.thumbnail = thumbnail.trim() || undefined;
            await vanityData.save();
        }

        // After saving, update the embed preview for the user
        const embed = new EmbedBuilder()
            .setTitle(replaceVars(vanityData.title, interaction, vanityData) || 'Vanity Embed Setup')
            .setDescription(replaceVars(vanityData.description, interaction, vanityData) || 'Use the buttons below to customize your vanity embed!\nYou can set the title, description, color, images, author, footer, timestamp, and channel. Once you are done, you can enable or disable the embed.')
            .setColor(vanityData.color || Colors.Greyple);
        if (vanityData.footer) {
            const footerObj = { text: replaceVars(vanityData.footer, interaction, vanityData) };
            if (vanityData.footerIcon) footerObj.iconURL = replaceVars(vanityData.footerIcon, interaction, vanityData);
            embed.setFooter(footerObj);
        }
        if (vanityData.timestamp) embed.setTimestamp();
        if (vanityData.image) embed.setImage(replaceVars(vanityData.image, interaction, vanityData));
        if (vanityData.thumbnail) embed.setThumbnail(replaceVars(vanityData.thumbnail, interaction, vanityData));
        if (vanityData.author) {
            const authorObj = { name: replaceVars(vanityData.author, interaction, vanityData) };
            if (vanityData.authorIcon) authorObj.iconURL = replaceVars(vanityData.authorIcon, interaction, vanityData);
            embed.setAuthor(authorObj);
        }
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('vanity_basicinfo')
                .setLabel('basics (title, description, color)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_images')
                .setLabel('images (main image, thumbnail)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_author')
                .setLabel('author (name, icon)')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('vanity_variables')
                .setLabel('variables')
                .setStyle(ButtonStyle.Success)
        );
        const buttons2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('vanity_footer')
                .setLabel('footer (text, icon)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('vanity_timestamp')
                .setLabel('timestamp')
                .setStyle(vanityData.timestamp ? ButtonStyle.Success : ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('vanity_enable')
                .setLabel(vanityData.enabled ? 'Disable' : 'Enable')
                .setStyle(vanityData.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        );
        // Always update the original message (like a button interaction)
        await interaction.update({ embeds: [embed], components: [row, buttons2] });
    },

    async handleButton(interaction) {
        console.log('Button/Select customId:', interaction.customId);
        let vanityData;
        try {
            vanityData = await Vanity.findOne({ userid: interaction.user.id, guildId: interaction.guild.id }) ||
                new Vanity({ userid: interaction.user.id, guildId: interaction.guild.id });
        } catch (error) {
            console.error('Database error in button handler:', error.message);
            await interaction.reply({ content: 'error ! please contact herillusions with screenshot !', ephemeral: true });
            return;
        }
        switch (interaction.customId) {
            case 'vanity_basicinfo': {
                const modal = new ModalBuilder()
                    .setCustomId('vanity_basicinfo_modal')
                    .setTitle('the main Info');
                const title = new TextInputBuilder()
                    .setCustomId('vanity_title')
                    .setLabel('the title')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.title || '');
                const description = new TextInputBuilder()
                    .setCustomId('vanity_description')
                    .setLabel('the description')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(false)
                    .setValue(vanityData.description || '');
                const color = new TextInputBuilder()
                    .setCustomId('vanity_color')
                    .setLabel('the color')
                    .setPlaceholder('ex: #FF5733')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.color || '');
                modal.addComponents(
                    new ActionRowBuilder().addComponents(title),
                    new ActionRowBuilder().addComponents(description),
                    new ActionRowBuilder().addComponents(color)
                );
                await interaction.showModal(modal);
                return;
            }
            case 'vanity_images': {
                const modal = new ModalBuilder()
                    .setCustomId('vanity_images_modal')
                    .setTitle('set your images');
                const bigImage = new TextInputBuilder()
                    .setCustomId('vanity_big_image')
                    .setLabel('main Image')
                    .setPlaceholder('ex: https://example.com/image.png OR {server_avatar} / {user_avatar}')
                    .setValue(vanityData.image || '')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false);
                const thumbnail = new TextInputBuilder()
                    .setCustomId('vanity_thumbnail')
                    .setLabel('the thumbnail')
                    .setPlaceholder('ex: https://example.com/image.png OR {server_avatar} / {user_avatar}')
                    .setValue(vanityData.thumbnail || '')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false);
                modal.addComponents(
                    new ActionRowBuilder().addComponents(bigImage),
                    new ActionRowBuilder().addComponents(thumbnail)
                );
                await interaction.showModal(modal);
                return;
            }
            case 'vanity_author': {
                const modal = new ModalBuilder()
                    .setCustomId('vanity_author_modal')
                    .setTitle('set the author info');
                const authorName = new TextInputBuilder()
                    .setCustomId('vanity_author_name')
                    .setLabel('the author Name')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.author || '');
                const authorURL = new TextInputBuilder()
                    .setCustomId('vanity_author_url')
                    .setLabel('the author icon')
                    .setPlaceholder('ex: https://example.com/image.png OR {server_avatar} / {user_avatar}')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.authorIcon || '');
                modal.addComponents(
                    new ActionRowBuilder().addComponents(authorName),
                    new ActionRowBuilder().addComponents(authorURL)
                );
                await interaction.showModal(modal);
                return;
            }
            case 'vanity_footer': {
                const modal = new ModalBuilder()
                    .setCustomId('vanity_footer_modal')
                    .setTitle('set your footer info');
                const footerText = new TextInputBuilder()
                    .setCustomId('vanity_footer_text')
                    .setLabel('footer Text')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.footer || '');
                const footerIcon = new TextInputBuilder()
                    .setCustomId('vanity_footer_icon')
                    .setLabel('footer Icon URL')
                    .setPlaceholder('ex: https://example.com/image.png OR {server_avatar} / {user_avatar}')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setValue(vanityData.footerIcon || '');
                modal.addComponents(
                    new ActionRowBuilder().addComponents(footerText),
                    new ActionRowBuilder().addComponents(footerIcon)
                );
                await interaction.showModal(modal);
                return;
            }
            case 'vanity_variables': {
                await interaction.reply({
                    content: 'Use these to bring it to life: \n\n`{user}` - mentions the user\n`{username}` - user\'s username\n`{server_name}` - server name\n`{vanity}` - vanity you set the bot to track\n`{role}` - the set vanity role mention\n`{server_avatar}` - the server icon\n`{user_avatar}` - the user avatar',
                    ephemeral: true
                });
                return;
            }
            case 'vanity_timestamp': {
                vanityData.timestamp = !vanityData.timestamp;
                await vanityData.save();
                // Rebuild the embed and buttons
                const embed = new EmbedBuilder()
                    .setTitle(replaceVars(vanityData.title, interaction, vanityData) || 'Vanity Embed Setup')
                    .setDescription(replaceVars(vanityData.description, interaction, vanityData) || 'Use the buttons below to customize your vanity embed!\nYou can set the title, description, color, images, author, footer, timestamp, and channel. Once you are done, you can enable or disable the embed.')
                    .setColor(vanityData.color || Colors.Greyple);
                if (vanityData.footer) {
                    const footerObj = { text: replaceVars(vanityData.footer, interaction, vanityData) };
                    if (vanityData.footerIcon) footerObj.iconURL = replaceVars(vanityData.footerIcon, interaction, vanityData);
                    embed.setFooter(footerObj);
                }
                if (vanityData.timestamp) embed.setTimestamp();
                if (vanityData.image) embed.setImage(replaceVars(vanityData.image, interaction, vanityData));
                if (vanityData.thumbnail) embed.setThumbnail(replaceVars(vanityData.thumbnail, interaction, vanityData));
                if (vanityData.author) {
                    const authorObj = { name: replaceVars(vanityData.author, interaction, vanityData) };
                    if (vanityData.authorIcon) authorObj.iconURL = replaceVars(vanityData.authorIcon, interaction, vanityData);
                    embed.setAuthor(authorObj);
                }
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('vanity_basicinfo')
                        .setLabel('basics (title, description, color)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_images')
                        .setLabel('images (main image, thumbnail)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_author')
                        .setLabel('author (name, icon)')
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId('vanity_variables')
                        .setLabel('variables')
                        .setStyle(ButtonStyle.Success)
                );
                const buttons2 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('vanity_footer')
                        .setLabel('footer (text, icon)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_timestamp')
                        .setLabel('timestamp')
                        .setStyle(vanityData.timestamp ? ButtonStyle.Success : ButtonStyle.Danger),
                    new ButtonBuilder()
                        .setCustomId('vanity_enable')
                        .setLabel(vanityData.enabled ? 'Disable' : 'Enable')
                        .setStyle(vanityData.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
                );
                await interaction.update({
                    embeds: [embed],
                    components: [row, buttons2],
                });
                return;
            }
            case 'vanity_enable': {
                vanityData.enabled = !vanityData.enabled;
                await vanityData.save();
                // Rebuild the embed and buttons
                const embed = new EmbedBuilder()
                    .setTitle(replaceVars(vanityData.title, interaction, vanityData) || 'Vanity Embed Setup')
                    .setDescription(replaceVars(vanityData.description, interaction, vanityData) || 'Use the buttons below to customize your vanity embed!\nYou can set the title, description, color, images, author, footer, timestamp, and channel. Once you are done, you can enable or disable the embed.')
                    .setColor(vanityData.color || Colors.Greyple);
                if (vanityData.footer) {
                    const footerObj = { text: replaceVars(vanityData.footer, interaction, vanityData) };
                    if (vanityData.footerIcon) footerObj.iconURL = replaceVars(vanityData.footerIcon, interaction, vanityData);
                    embed.setFooter(footerObj);
                }
                if (vanityData.timestamp) embed.setTimestamp();
                if (vanityData.image) embed.setImage(replaceVars(vanityData.image, interaction, vanityData));
                if (vanityData.thumbnail) embed.setThumbnail(replaceVars(vanityData.thumbnail, interaction, vanityData));
                if (vanityData.author) {
                    const authorObj = { name: replaceVars(vanityData.author, interaction, vanityData) };
                    if (vanityData.authorIcon) authorObj.iconURL = replaceVars(vanityData.authorIcon, interaction, vanityData);
                    embed.setAuthor(authorObj);
                }
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('vanity_basicinfo')
                        .setLabel('basics (title, description, color)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_images')
                        .setLabel('images (main image, thumbnail)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_author')
                        .setLabel('author (name, icon)')
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId('vanity_variables')
                        .setLabel('variables')
                        .setStyle(ButtonStyle.Success)
                );
                const buttons2 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('vanity_footer')
                        .setLabel('footer (text, icon)')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('vanity_timestamp')
                        .setLabel('timestamp')
                        .setStyle(vanityData.timestamp ? ButtonStyle.Success : ButtonStyle.Danger),
                    new ButtonBuilder()
                        .setCustomId('vanity_enable')
                        .setLabel(vanityData.enabled ? 'Disable' : 'Enable')
                        .setStyle(vanityData.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
                );
                await interaction.update({
                    embeds: [embed],
                    components: [row, buttons2],
                });
                return;
            }
            default: {
                await interaction.reply({ content: 'unknown button interaction! ask herillusions', ephemeral: true });
                return;
            }
        }
    }
};


